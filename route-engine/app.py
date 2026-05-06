from flask import Flask, request, jsonify
from flask_cors import CORS
import os
from solver import solve_vrp

app = Flask(__name__)
CORS(app)


@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'service': 'CleanRoute Route Engine'})


@app.route('/optimize', methods=['POST'])
def optimize():
    """
    Expects JSON:
    {
        "depot": {"lat": 12.97, "lng": 77.59},
        "nodes": [
            {"id": "...", "lat": ..., "lng": ..., "demand": ..., "label": "...", "priority": ...}
        ],
        "vehicleCount": 3,
        "vehicleCapacity": 500
    }
    """
    try:
        data = request.get_json()
        depot = data.get('depot', {'lat': 12.9716, 'lng': 77.5946})
        nodes = data.get('nodes', [])
        vehicle_count = data.get('vehicleCount', 2)
        vehicle_capacity = data.get('vehicleCapacity', 500)

        if not nodes:
            return jsonify({'routes': [], 'message': 'No nodes to optimize'})

        routes = solve_vrp(depot, nodes, vehicle_count, vehicle_capacity)
        return jsonify({'routes': routes})

    except Exception as e:
        app.logger.exception("Route optimization failed")
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    port = int(os.environ.get('PORT', os.environ.get('ROUTE_ENGINE_PORT', 8080)))
    debug = os.environ.get('FLASK_DEBUG', 'false').lower() == 'true'
    app.run(host='0.0.0.0', port=port, debug=debug)
