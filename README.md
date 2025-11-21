# 5G Core Management System

A comprehensive 5G Core Network Management System implementing RESTCONF (RFC 8040) and NETCONF protocols for network function configuration and monitoring.

## 🎯 Features

- ✅ RESTCONF API (RFC 8040 compliant)
- ✅ NETCONF server (RFC 6241)
- ✅ YANG data models for 5G network functions
- ✅ Real-time dashboard for AMF, SMF, UPF monitoring
- ✅ Subscriber (UE) management
- ✅ PDU session tracking
- ✅ Docker-based microservices architecture

## 🏗️ Architecture
```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   React     │────▶│   Flask      │────▶│  Open5GS    │
│  Dashboard  │     │NETCONF/REST  │     │    Core     │
└─────────────┘     └──────────────┘     └─────────────┘
                           │                     │
                           ▼                     ▼
                    ┌──────────────┐     ┌─────────────┐
                    │   NETCONF    │     │   MongoDB   │
                    │   Server     │     │             │
                    └──────────────┘     └─────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 18+ (for development)
- Python 3.11+ (for development)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/YOUR_USERNAME/5g-core-management-system.git
cd 5g-core-management-system
```

2. Start all services:
```bash
docker-compose up -d
```

3. Access services:
- **Dashboard**: http://localhost:3001
- **RESTCONF API**: http://localhost:5000/restconf
- **Backend API**: http://localhost:5000/api
- **Open5GS WebUI**: http://localhost:3000

## 📡 API Examples

### Get AMF Configuration
```bash
curl http://localhost:5000/restconf/data/open5gs:core/amf
```

### Register New Subscriber
```bash
curl -X POST http://localhost:5000/restconf/data/open5gs:subscribers \
  -H "Content-Type: application/json" \
  -d '{"imsi": "310150999888777", "k": "00112233445566778899aabbccddeeff"}'
```

### Deregister UE
```bash
curl -X POST http://localhost:5000/restconf/operations/open5gs:deregister-ue \
  -H "Content-Type: application/json" \
  -d '{"input": {"imsi": "310150999888777"}}'
```

## 🛠️ Technology Stack

**Backend:**
- Python Flask
- RESTCONF (RFC 8040)
- NETCONF (RFC 6241)
- MongoDB
- YANG Models

**Frontend:**
- React 18
- Vite
- Tailwind CSS
- Lucide Icons

**Infrastructure:**
- Docker & Docker Compose
- Nginx

## 📚 Documentation

See [FLOWCHART.txt](FLOWCHART.txt) for detailed architecture diagrams.

## 🎓 Academic Use

This project is designed for educational and research purposes, demonstrating:
- 5G core network architecture
- Network management protocols (RESTCONF/NETCONF)
- Microservices design patterns
- Real-time monitoring systems

## 📝 License

MIT License - See [LICENSE](LICENSE) file for details

## 👤 Author

Om Shinde

## 🙏 Acknowledgments

- Open5GS Project
- 3GPP Standards
- IETF RFC 8040 (RESTCONF)