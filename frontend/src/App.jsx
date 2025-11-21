import React, { useState, useEffect } from 'react';
import { Activity, Wifi, Users, Database, Signal, AlertCircle, CheckCircle, XCircle } from 'lucide-react';

const App = () => {
  const [amfStatus, setAmfStatus] = useState({ status: 'active', load: 45, sessions: 127 });
  const [smfStatus, setSmfStatus] = useState({ status: 'active', load: 62, sessions: 89 });
  const [upfStatus, setUpfStatus] = useState({ status: 'active', throughput: 1240, packets: 45632 });
  const [ues, setUes] = useState([
    { id: 'UE-001', imsi: '310150123456789', status: 'connected', ip: '10.45.0.2', amf: 'AMF-01' },
    { id: 'UE-002', imsi: '310150123456790', status: 'connected', ip: '10.45.0.3', amf: 'AMF-01' },
    { id: 'UE-003', imsi: '310150123456791', status: 'idle', ip: '10.45.0.4', amf: 'AMF-01' }
  ]);
  const [sessions, setSessions] = useState([
    { id: 'PDU-001', ue: 'UE-001', type: 'IPv4', qos: '5QI-9', upf: 'UPF-01', dataVolume: '2.4 GB' },
    { id: 'PDU-002', ue: 'UE-002', type: 'IPv4', qos: '5QI-7', upf: 'UPF-01', dataVolume: '1.8 GB' }
  ]);
  const [logs, setLogs] = useState([
    { time: '14:32:15', level: 'INFO', message: 'UE-002 registration complete' },
    { time: '14:31:48', level: 'INFO', message: 'PDU session established for UE-001' },
    { time: '14:30:22', level: 'WARNING', message: 'AMF load approaching threshold' }
  ]);
  const [newUeImsi, setNewUeImsi] = useState('');
  const [selectedTab, setSelectedTab] = useState('overview');

  useEffect(() => {
    const interval = setInterval(() => {
      setAmfStatus(prev => ({
        ...prev,
        load: Math.min(95, Math.max(20, prev.load + (Math.random() - 0.5) * 10)),
        sessions: prev.sessions + Math.floor(Math.random() * 3 - 1)
      }));
      setSmfStatus(prev => ({
        ...prev,
        load: Math.min(95, Math.max(20, prev.load + (Math.random() - 0.5) * 8)),
        sessions: prev.sessions + Math.floor(Math.random() * 2 - 1)
      }));
      setUpfStatus(prev => ({
        ...prev,
        throughput: Math.max(800, prev.throughput + (Math.random() - 0.5) * 200),
        packets: prev.packets + Math.floor(Math.random() * 1000)
      }));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const registerUe = () => {
    if (newUeImsi.length === 15) {
      const newId = `UE-${String(ues.length + 1).padStart(3, '0')}`;
      const newUe = {
        id: newId,
        imsi: newUeImsi,
        status: 'connected',
        ip: `10.45.0.${ues.length + 2}`,
        amf: 'AMF-01'
      };
      setUes([...ues, newUe]);
      setLogs([{ time: new Date().toLocaleTimeString(), level: 'INFO', message: `${newId} registration complete` }, ...logs]);
      setNewUeImsi('');
    }
  };

  const disconnectUe = (ueId) => {
    setUes(ues.map(ue => ue.id === ueId ? { ...ue, status: 'idle' } : ue));
    setLogs([{ time: new Date().toLocaleTimeString(), level: 'INFO', message: `${ueId} disconnected` }, ...logs]);
  };

  const createSession = (ueId) => {
    const newSession = {
      id: `PDU-${String(sessions.length + 1).padStart(3, '0')}`,
      ue: ueId,
      type: 'IPv4',
      qos: '5QI-9',
      upf: 'UPF-01',
      dataVolume: '0 MB'
    };
    setSessions([...sessions, newSession]);
    setLogs([{ time: new Date().toLocaleTimeString(), level: 'INFO', message: `PDU session ${newSession.id} established for ${ueId}` }, ...logs]);
  };

  const StatusIndicator = ({ status }) => {
    if (status === 'active') return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (status === 'warning') return <AlertCircle className="w-5 h-5 text-yellow-500" />;
    return <XCircle className="w-5 h-5 text-red-500" />;
  };

  const LoadBar = ({ value, label }) => (
    <div className="mt-2">
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-600">{label}</span>
        <span className="font-semibold">{Math.round(value)}%</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className={`h-2 rounded-full transition-all duration-500 ${
            value > 80 ? 'bg-red-500' : value > 60 ? 'bg-yellow-500' : 'bg-green-500'
          }`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Signal className="w-8 h-8 text-white" />
                <div>
                  <h1 className="text-3xl font-bold text-white">5G Core Management System</h1>
                  <p className="text-blue-100 text-sm">RESTCONF Control Plane & Monitoring</p>
                </div>
              </div>
              <div className="flex items-center space-x-2 bg-white/20 px-4 py-2 rounded-lg">
                <Activity className="w-5 h-5 text-white animate-pulse" />
                <span className="text-white font-semibold">LIVE</span>
              </div>
            </div>
          </div>

          <div className="border-b border-gray-200">
            <div className="flex space-x-1 p-2">
              {['overview', 'ues', 'sessions', 'logs'].map(tab => (
                <button
                  key={tab}
                  onClick={() => setSelectedTab(tab)}
                  className={`px-6 py-2 rounded-lg font-medium transition-all ${
                    selectedTab === tab
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6">
            {selectedTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-3 gap-6">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl border border-blue-200">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <Database className="w-6 h-6 text-blue-600" />
                        <h3 className="text-lg font-bold text-gray-800">AMF</h3>
                      </div>
                      <StatusIndicator status={amfStatus.status} />
                    </div>
                    <p className="text-sm text-gray-600 mb-3">Access & Mobility Management</p>
                    <LoadBar value={amfStatus.load} label="CPU Load" />
                    <div className="mt-4 pt-4 border-t border-blue-200">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Active Sessions</span>
                        <span className="font-bold text-blue-600">{amfStatus.sessions}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-xl border border-purple-200">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <Users className="w-6 h-6 text-purple-600" />
                        <h3 className="text-lg font-bold text-gray-800">SMF</h3>
                      </div>
                      <StatusIndicator status={smfStatus.status} />
                    </div>
                    <p className="text-sm text-gray-600 mb-3">Session Management Function</p>
                    <LoadBar value={smfStatus.load} label="CPU Load" />
                    <div className="mt-4 pt-4 border-t border-purple-200">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">PDU Sessions</span>
                        <span className="font-bold text-purple-600">{smfStatus.sessions}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl border border-green-200">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <Wifi className="w-6 h-6 text-green-600" />
                        <h3 className="text-lg font-bold text-gray-800">UPF</h3>
                      </div>
                      <StatusIndicator status={upfStatus.status} />
                    </div>
                    <p className="text-sm text-gray-600 mb-3">User Plane Function</p>
                    <div className="space-y-3 mt-4">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Throughput</span>
                        <span className="font-bold text-green-600">{Math.round(upfStatus.throughput)} Mbps</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Packets/s</span>
                        <span className="font-bold text-green-600">{upfStatus.packets.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                  <h3 className="text-lg font-bold mb-4 flex items-center">
                    <Activity className="w-5 h-5 mr-2 text-blue-600" />
                    System Metrics
                  </h3>
                  <div className="grid grid-cols-4 gap-4">
                    <div className="bg-white p-4 rounded-lg shadow-sm">
                      <div className="text-sm text-gray-600 mb-1">Total UEs</div>
                      <div className="text-2xl font-bold text-gray-800">{ues.length}</div>
                    </div>
                    <div className="bg-white p-4 rounded-lg shadow-sm">
                      <div className="text-sm text-gray-600 mb-1">Connected UEs</div>
                      <div className="text-2xl font-bold text-green-600">
                        {ues.filter(u => u.status === 'connected').length}
                      </div>
                    </div>
                    <div className="bg-white p-4 rounded-lg shadow-sm">
                      <div className="text-sm text-gray-600 mb-1">Active Sessions</div>
                      <div className="text-2xl font-bold text-purple-600">{sessions.length}</div>
                    </div>
                    <div className="bg-white p-4 rounded-lg shadow-sm">
                      <div className="text-sm text-gray-600 mb-1">Network Health</div>
                      <div className="text-2xl font-bold text-blue-600">98%</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {selectedTab === 'ues' && (
              <div className="space-y-6">
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <h3 className="font-bold mb-3">Register New UE</h3>
                  <div className="flex space-x-3">
                    <input
                      type="text"
                      placeholder="IMSI (15 digits)"
                      value={newUeImsi}
                      onChange={(e) => setNewUeImsi(e.target.value.replace(/\D/g, '').slice(0, 15))}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <button
                      onClick={registerUe}
                      disabled={newUeImsi.length !== 15}
                      className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                    >
                      Register UE
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">UE ID</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">IMSI</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">IP Address</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">AMF</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {ues.map(ue => (
                        <tr key={ue.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-mono text-sm">{ue.id}</td>
                          <td className="px-4 py-3 font-mono text-sm">{ue.imsi}</td>
                          <td className="px-4 py-3">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              ue.status === 'connected' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                            }`}>
                              {ue.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-sm">{ue.ip}</td>
                          <td className="px-4 py-3 text-sm">{ue.amf}</td>
                          <td className="px-4 py-3 space-x-2">
                            {ue.status === 'connected' && (
                              <>
                                <button
                                  onClick={() => createSession(ue.id)}
                                  className="px-3 py-1 bg-purple-600 text-white text-xs rounded hover:bg-purple-700"
                                >
                                  Create Session
                                </button>
                                <button
                                  onClick={() => disconnectUe(ue.id)}
                                  className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700"
                                >
                                  Disconnect
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {selectedTab === 'sessions' && (
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Session ID</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">UE</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Type</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">QoS</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">UPF</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Data Volume</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {sessions.map(session => (
                      <tr key={session.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-mono text-sm">{session.id}</td>
                        <td className="px-4 py-3 font-mono text-sm">{session.ue}</td>
                        <td className="px-4 py-3 text-sm">{session.type}</td>
                        <td className="px-4 py-3">
                          <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">
                            {session.qos}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm">{session.upf}</td>
                        <td className="px-4 py-3 text-sm font-semibold">{session.dataVolume}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {selectedTab === 'logs' && (
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <div className="bg-gray-900 p-4 font-mono text-sm space-y-2 max-h-96 overflow-y-auto">
                  {logs.map((log, idx) => (
                    <div key={idx} className="flex space-x-4">
                      <span className="text-gray-500">{log.time}</span>
                      <span className={`font-semibold ${
                        log.level === 'INFO' ? 'text-green-400' : 
                        log.level === 'WARNING' ? 'text-yellow-400' : 'text-red-400'
                      }`}>
                        {log.level}
                      </span>
                      <span className="text-gray-300">{log.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;