"""
CVRP Solver using Google OR-Tools
Solves the Capacitated Vehicle Routing Problem for waste collection routes.
"""

import math
import requests
from ortools.constraint_solver import routing_enums_pb2, pywrapcp


def haversine(lat1, lng1, lat2, lng2):
    """Calculate distance in meters between two GPS coordinates."""
    R = 6371000  # Earth's radius in meters
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lng2 - lng1)

    a = math.sin(d_phi / 2) ** 2 + \
        math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    return R * c


def build_distance_matrix(locations, use_osrm=True):
    """
    Build a distance matrix. Tries OSRM first for real road distances,
    falls back to haversine (straight-line) if OSRM fails.
    """
    n = len(locations)

    if use_osrm and n <= 100:  # OSRM demo server limit
        try:
            coords = ';'.join([f"{loc['lng']},{loc['lat']}" for loc in locations])
            url = f"http://router.project-osrm.org/table/v1/driving/{coords}?annotations=distance"
            resp = requests.get(url, timeout=15)

            if resp.status_code == 200:
                data = resp.json()
                if data.get('code') == 'Ok':
                    # OSRM returns distances in meters
                    return data['distances']
        except Exception as e:
            print(f"OSRM fallback to haversine: {e}")

    # Fallback: haversine distance matrix
    matrix = []
    for i in range(n):
        row = []
        for j in range(n):
            if i == j:
                row.append(0)
            else:
                d = haversine(
                    locations[i]['lat'], locations[i]['lng'],
                    locations[j]['lat'], locations[j]['lng']
                )
                row.append(int(d))
        matrix.append(row)

    return matrix


def solve_vrp(depot, nodes, vehicle_count, vehicle_capacity):
    """
    Solve a Capacitated Vehicle Routing Problem.

    Args:
        depot: dict with lat, lng
        nodes: list of dicts with id, lat, lng, demand, label, priority
        vehicle_count: number of vehicles
        vehicle_capacity: capacity per vehicle (liters)

    Returns:
        list of route dicts with vehicleId, stops, totalDistance, estimatedTime
    """
    # Build locations list: depot first, then nodes
    locations = [{'lat': depot['lat'], 'lng': depot['lng']}]
    for node in nodes:
        locations.append({'lat': node['lat'], 'lng': node['lng']})

    # Demands: depot has 0 demand
    demands = [0] + [node.get('demand', 20) for node in nodes]

    # Build distance matrix
    distance_matrix = build_distance_matrix(locations)
    num_locations = len(locations)

    if num_locations <= 1:
        return []

    # Ensure vehicle count doesn't exceed locations
    actual_vehicles = min(vehicle_count, num_locations - 1)

    # Create routing index manager
    manager = pywrapcp.RoutingIndexManager(num_locations, actual_vehicles, 0)  # 0 = depot index

    # Create routing model
    routing = pywrapcp.RoutingModel(manager)

    # Distance callback
    def distance_callback(from_index, to_index):
        from_node = manager.IndexToNode(from_index)
        to_node = manager.IndexToNode(to_index)
        return distance_matrix[from_node][to_node]

    transit_callback_index = routing.RegisterTransitCallback(distance_callback)
    routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)

    # Capacity constraint
    def demand_callback(from_index):
        from_node = manager.IndexToNode(from_index)
        return demands[from_node]

    demand_callback_index = routing.RegisterUnaryTransitCallback(demand_callback)
    routing.AddDimensionWithVehicleCapacity(
        demand_callback_index,
        0,  # null slack
        [vehicle_capacity] * actual_vehicles,
        True,  # start cumul to zero
        'Capacity'
    )

    # Allow dropping nodes if capacity is exceeded (penalized)
    penalty = 100000
    for node in range(1, num_locations):
        routing.AddDisjunction([manager.NodeToIndex(node)], penalty)

    # Search parameters
    search_params = pywrapcp.DefaultRoutingSearchParameters()
    search_params.first_solution_strategy = (
        routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
    )
    search_params.local_search_metaheuristic = (
        routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
    )
    search_params.time_limit.seconds = 10

    # Solve
    solution = routing.SolveWithParameters(search_params)

    if not solution:
        print("OR-Tools: No solution found, falling back to nearest-neighbor")
        return nearest_neighbor_fallback(depot, nodes, vehicle_count)

    # Extract routes
    routes = []
    for vehicle_id in range(actual_vehicles):
        route_stops = []
        total_distance = 0
        index = routing.Start(vehicle_id)

        while not routing.IsEnd(index):
            node_index = manager.IndexToNode(index)

            if node_index > 0:  # skip depot
                node_data = nodes[node_index - 1]
                stop = {
                    'lat': node_data['lat'],
                    'lng': node_data['lng'],
                    'label': node_data.get('label', f'Stop {node_index}'),
                }
                if 'reportId' in node_data:
                    stop['reportId'] = node_data['reportId']
                else:
                    stop['binId'] = node_data.get('id')
                route_stops.append(stop)

            previous_index = index
            index = solution.Value(routing.NextVar(index))
            total_distance += routing.GetArcCostForVehicle(previous_index, index, vehicle_id)

        if route_stops:
            total_km = total_distance / 1000.0
            routes.append({
                'vehicleId': f'TRUCK-{str(vehicle_id + 1).zfill(2)}',
                'stops': route_stops,
                'totalDistance': round(total_km, 2),
                'estimatedTime': round(total_km / 25 * 60)  # ~25 km/h in city
            })

    return routes


def nearest_neighbor_fallback(depot, nodes, vehicle_count):
    """Simple nearest-neighbor heuristic as fallback."""
    sorted_nodes = sorted(nodes, key=lambda n: n.get('priority', 0), reverse=True)
    per_vehicle = max(1, len(sorted_nodes) // vehicle_count)
    routes = []

    for v in range(vehicle_count):
        chunk = sorted_nodes[v * per_vehicle: (v + 1) * per_vehicle]
        if not chunk:
            continue

        # Nearest-neighbor ordering
        ordered = []
        current = depot
        remaining = list(chunk)

        while remaining:
            nearest_idx = 0
            nearest_dist = float('inf')
            for i, node in enumerate(remaining):
                d = haversine(current['lat'], current['lng'], node['lat'], node['lng'])
                if d < nearest_dist:
                    nearest_dist = d
                    nearest_idx = i
            ordered.append(remaining.pop(nearest_idx))
            current = ordered[-1]

        # Calculate total distance
        total_dist = 0
        prev = depot
        for stop in ordered:
            total_dist += haversine(prev['lat'], prev['lng'], stop['lat'], stop['lng'])
            prev = stop
        total_dist += haversine(prev['lat'], prev['lng'], depot['lat'], depot['lng'])
        total_km = total_dist / 1000.0

        routes.append({
            'vehicleId': f'TRUCK-{str(v + 1).zfill(2)}',
            'stops': [{
                'lat': n['lat'],
                'lng': n['lng'],
                'label': n.get('label', ''),
                'binId': n.get('id'),
                'reportId': n.get('reportId')
            } for n in ordered],
            'totalDistance': round(total_km, 2),
            'estimatedTime': round(total_km / 25 * 60)
        })

    return routes
