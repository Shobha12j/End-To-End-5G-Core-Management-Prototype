from flask import Flask, jsonify, request
from flask_cors import CORS
from pymongo import MongoClient
import threading
import time

app = Flask(__name__)
CORS(app)

# MongoDB connection
try:
    mongo_client = MongoClient('mongodb://mongodb:27017/', serverSelectionTimeoutMS=2000)
    db = mongo_client['open5gs']
except Exception as e:
    print(f"MongoDB connection failed: {e}")
    db = None

# Cache for metrics
metrics_cache = {
    'amf': {'status': 'active', 'load': 45, 'sessions': 127, 'registered_ues': 3},
    'smf': {'status': 'active', 'load': 62, 'sessions': 89, 'pdu_sessions': 89},
    'upf': {'status': 'active', 'throughput': 1240, 'packets': 45632}
}

def fetch_open5gs_metrics():
    """Background thread to fetch metrics from Open5GS"""
    while True:
        try:
            if db is not None:
                subscribers = db.subscribers.count_documents({})
                sessions = db.sessions.count_documents({'state': 'ACTIVE'})
                
                metrics_cache['amf']['registered_ues'] = subscribers
                metrics_cache['amf']['sessions'] = sessions
                metrics_cache['smf']['pdu_sessions'] = sessions
                
                metrics_cache['amf']['load'] = min(95, (sessions / 100) * 80) if sessions > 0 else 45
                metrics_cache['smf']['load'] = min(95, (sessions / 80) * 75) if sessions > 0 else 62
        except Exception as e:
            print(f"Error fetching metrics: {e}")
        
        time.sleep(2)

# Start metrics collection thread
threading.Thread(target=fetch_open5gs_metrics, daemon=True).start()

# ============================================
# RESTCONF API Endpoints (RFC 8040)
# ============================================

@app.route('/restconf/data/open5gs:core/amf', methods=['GET'])
def get_amf_config():
    """RESTCONF GET - Retrieve AMF configuration"""
    amf_config = {
        'open5gs:amf': {
            'id': 'AMF-01',
            'guami': {
                'plmn-id': {'mcc': '310', 'mnc': '150'},
                'amf-region-id': '02',
                'amf-set-id': '001',
                'amf-pointer': '00'
            },
            'tai': {
                'plmn-id': {'mcc': '310', 'mnc': '150'},
                'tac': '0001'
            },
            'ngap': {'addr': '0.0.0.0', 'port': 7777},
            'metrics': metrics_cache['amf']
        }
    }
    return jsonify(amf_config), 200

@app.route('/restconf/data/open5gs:core/smf', methods=['GET'])
def get_smf_config():
    """RESTCONF GET - Retrieve SMF configuration"""
    smf_config = {
        'open5gs:smf': {
            'id': 'SMF-01',
            'pfcp': {'addr': '0.0.0.0', 'port': 8805},
            'subnet': [
                {'dnn': 'internet', 'cidr': '10.45.0.0/16'}
            ],
            'metrics': metrics_cache['smf']
        }
    }
    return jsonify(smf_config), 200

@app.route('/restconf/data/open5gs:core/upf', methods=['GET'])
def get_upf_config():
    """RESTCONF GET - Retrieve UPF configuration"""
    upf_config = {
        'open5gs:upf': {
            'id': 'UPF-01',
            'pfcp': {'addr': '0.0.0.0', 'port': 8805},
            'gtpu': {'addr': '0.0.0.0', 'port': 2152},
            'metrics': metrics_cache['upf']
        }
    }
    return jsonify(upf_config), 200

@app.route('/restconf/data/open5gs:subscribers', methods=['GET'])
def get_subscribers():
    """RESTCONF GET - List all subscribers (UEs)"""
    if db is None:
        return jsonify({'open5gs:subscribers': {'subscriber': []}}), 200
    
    try:
        subscribers = list(db.subscribers.find({}, {'_id': 0}))
        return jsonify({'open5gs:subscribers': {'subscriber': subscribers}}), 200
    except Exception as e:
        print(f"Error fetching subscribers: {e}")
        return jsonify({'open5gs:subscribers': {'subscriber': []}}), 200

@app.route('/restconf/data/open5gs:subscribers', methods=['POST'])
def create_subscriber():
    """RESTCONF POST - Register new subscriber"""
    data = request.json
    
    if not data or 'imsi' not in data:
        return jsonify({'error': 'IMSI is required'}), 400
    
    subscriber = {
        'imsi': data.get('imsi'),
        'msisdn': data.get('msisdn', ''),
        'security': {
            'k': data.get('k', '00112233445566778899aabbccddeeff'),
            'opc': data.get('opc', '63bfa50ee6523365ff14c1f45f88737d'),
            'amf': data.get('amf', '8000')
        },
        'slice': [
            {
                'sst': 1,
                'default_indicator': True,
                'session': [
                    {
                        'name': 'internet',
                        'type': 'IPv4',
                        'ambr': {'uplink': '1 Gbps', 'downlink': '1 Gbps'},
                        'qos': {'index': 9, 'arp': {'priority': 8}}
                    }
                ]
            }
        ]
    }
    
    if db is not None:
        try:
            db.subscribers.insert_one(subscriber.copy())
        except Exception as e:
            print(f"Error inserting subscriber: {e}")
    
    return jsonify({'status': 'created', 'subscriber': subscriber}), 201

@app.route('/restconf/data/open5gs:subscribers/subscriber=<imsi>', methods=['DELETE'])
def delete_subscriber(imsi):
    """RESTCONF DELETE - Remove subscriber"""
    if db is None:
        return jsonify({'error': 'Database not available'}), 503
    
    try:
        result = db.subscribers.delete_one({'imsi': imsi})
        if result.deleted_count > 0:
            return jsonify({'status': 'deleted', 'imsi': imsi}), 200
        return jsonify({'error': 'Subscriber not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/restconf/operations/open5gs:deregister-ue', methods=['POST'])
def deregister_ue():
    """RESTCONF RPC - Deregister UE from AMF"""
    data = request.json
    
    if not data or 'input' not in data or 'imsi' not in data['input']:
        return jsonify({'error': 'IMSI is required in input'}), 400
    
    imsi = data['input']['imsi']
    
    if db is not None:
        try:
            db.sessions.update_one(
                {'imsi': imsi},
                {'$set': {'state': 'DEREGISTERED'}}
            )
        except Exception as e:
            print(f"Error deregistering UE: {e}")
    
    return jsonify({
        'output': {
            'result': 'success',
            'message': f'UE {imsi} deregistered'
        }
    }), 200

# ============================================
# Additional REST API for dashboard
# ============================================

@app.route('/api/metrics', methods=['GET'])
def get_metrics():
    """Get all NF metrics"""
    return jsonify(metrics_cache), 200

@app.route('/api/logs', methods=['GET'])
def get_logs():
    """Get recent system logs"""
    logs = [
        {'time': '14:32:15', 'level': 'INFO', 'nf': 'AMF', 'message': 'UE registration complete'},
        {'time': '14:31:48', 'level': 'INFO', 'nf': 'SMF', 'message': 'PDU session established'},
        {'time': '14:30:22', 'level': 'WARNING', 'nf': 'AMF', 'message': 'High CPU load detected'}
    ]
    return jsonify(logs), 200

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy', 
        'services': ['AMF', 'SMF', 'UPF'],
        'database': 'connected' if db is not None else 'disconnected'
    }), 200

@app.route('/', methods=['GET'])
def index():
    """Root endpoint"""
    return jsonify({
        'name': '5G Core Management System',
        'version': '1.0.0',
        'restconf': '/restconf/data/open5gs:*',
        'api': '/api/*'
    }), 200

if __name__ == '__main__':
    print("=" * 60)
    print("5G Core RESTCONF Server Starting...")
    print("=" * 60)
    print("RESTCONF endpoints:")
    print("  GET  /restconf/data/open5gs:core/amf")
    print("  GET  /restconf/data/open5gs:core/smf")
    print("  GET  /restconf/data/open5gs:core/upf")
    print("  GET  /restconf/data/open5gs:subscribers")
    print("  POST /restconf/data/open5gs:subscribers")
    print("  DEL  /restconf/data/open5gs:subscribers/subscriber=<imsi>")
    print("  POST /restconf/operations/open5gs:deregister-ue")
    print("=" * 60)
    app.run(host='0.0.0.0', port=5000, debug=True)