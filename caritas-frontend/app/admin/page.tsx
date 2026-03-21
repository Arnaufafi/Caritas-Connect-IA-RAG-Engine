"use client";

import React, { useState, useEffect } from 'react';
import { Heart, LogOut, ArrowLeft, Users, CheckCircle2, XCircle, AlertCircle, Loader2, Search, Filter } from 'lucide-react';

const API_BASE = "http://localhost:8080";

export default function AdminPanel() {
  const [user, setUser] = useState<any>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [selectedTab, setSelectedTab] = useState<'users' | 'requests' | 'analytics'>('users');
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isPasswordVerified, setIsPasswordVerified] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    const storedUser = localStorage.getItem('caritas_user');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      fetchAdminData();
    } else {
      window.location.href = '/';
    }
    setIsCheckingAuth(false);
  }, []);

  const fetchAdminData = async () => {
    setIsLoading(true);
    try {
      // Simulamos una llamada al backend para obtener datos de admin
      // En producción, esto vendría del backend
      setAdminUsers([
        {
          id: '1',
          email: 'juan@example.com',
          rol: ['Voluntario'],
          estado: 'activo',
          fecha_registro: '2026-01-15',
          actividad: 3,
          fiabilidad: 92
        },
        {
          id: '2',
          email: 'maria@example.com',
          rol: ['Donante'],
          estado: 'activo',
          fecha_registro: '2026-02-01',
          actividad: 1,
          fiabilidad: 85
        },
        {
          id: '3',
          email: 'carlos@example.com',
          rol: ['Beneficiario'],
          estado: 'pendiente',
          fecha_registro: '2026-03-10',
          actividad: 0,
          fiabilidad: 0
        },
        {
          id: '4',
          email: 'ana@example.com',
          rol: ['Voluntario', 'Donante'],
          estado: 'activo',
          fecha_registro: '2025-12-20',
          actividad: 7,
          fiabilidad: 98
        }
      ]);
    } catch (e) {
      console.error(e);
    }
    setIsLoading(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('caritas_user');
    window.location.href = '/';
  };

  const handleUserAction = (userId: string, action: 'approve' | 'reject' | 'suspend') => {
    alert(`Acción "${action}" aplicada al usuario ${userId}`);
    // Aquí iría la lógica real del backend
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === '1234') {
      setIsPasswordVerified(true);
      setPasswordError('');
    } else {
      setPasswordError('Contraseña incorrecta');
      setPasswordInput('');
    }
  };

  const filteredUsers = adminUsers.filter(u => 
    u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.rol.some((r: string) => r.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const stats = {
    totalUsers: adminUsers.length,
    activeUsers: adminUsers.filter(u => u.estado === 'activo').length,
    pendingRequests: adminUsers.filter(u => u.estado === 'pendiente').length,
    avgReliability: Math.round(adminUsers.reduce((acc, u) => acc + u.fiabilidad, 0) / adminUsers.length)
  };

  if (isCheckingAuth) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-red-600" size={48} /></div>;

  if (!isPasswordVerified) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-3xl p-12 border border-slate-100 shadow-2xl text-center">
            <div className="flex justify-center mb-6">
              <Heart className="text-red-600" size={48} fill="currentColor" />
            </div>
            <h1 className="text-4xl font-black tracking-tighter mb-2 text-black">Panel de Administración</h1>
            <p className="text-slate-400 font-medium mb-8">Ingresa la contraseña para continuar</p>

            <form onSubmit={handlePasswordSubmit} className="space-y-6">
              <div>
                <input
                  type="password"
                  placeholder="Contraseña"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-red-50 font-bold text-lg"
                  autoFocus
                />
                {passwordError && (
                  <p className="text-red-600 font-bold mt-2">❌ {passwordError}</p>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-red-600 text-white rounded-2xl font-bold hover:bg-red-700 transition-colors"
              >
                Acceder
              </button>
            </form>

            <button
              onClick={() => window.location.href = '/'}
              className="w-full mt-4 py-3 text-slate-500 hover:text-slate-700 font-bold transition"
            >
              Volver al inicio
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* NAV */}
      <nav className="flex items-center justify-between px-8 py-4 bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm">
        <button onClick={() => window.location.href = '/'} className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition">
          <Heart className="text-red-600" size={32} fill="currentColor" />
          <span className="text-2xl font-black text-red-700 tracking-tighter">Cáritas Admin</span>
        </button>
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-500 font-bold">{user?.email}</span>
          <button onClick={handleLogout} className="text-slate-400 hover:text-red-600 font-bold transition-colors flex items-center gap-2"><LogOut size={18}/> Salir</button>
        </div>
      </nav>

      {/* CONTENIDO PRINCIPAL */}
      <div className="max-w-7xl mx-auto py-12 px-8">
        <header className="mb-12">
          <div className="flex items-center gap-3 mb-4">
            <button onClick={() => window.location.href = '/'} className="flex items-center gap-2 text-slate-400 hover:text-red-600 font-bold transition"><ArrowLeft size={20}/> Volver</button>
          </div>
          <h1 className="text-6xl font-black tracking-tighter">Panel de <span className="text-red-600">Administración</span></h1>
          <p className="text-slate-400 font-medium mt-2">Gestión de usuarios, solicitudes y análisis.</p>
        </header>

        {/* ESTADÍSTICAS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <span className="text-slate-500 font-bold uppercase text-xs">Usuarios Totales</span>
              <Users className="text-blue-500" size={24}/>
            </div>
            <p className="text-4xl font-black">{stats.totalUsers}</p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <span className="text-slate-500 font-bold uppercase text-xs">Usuarios Activos</span>
              <CheckCircle2 className="text-green-500" size={24}/>
            </div>
            <p className="text-4xl font-black text-green-600">{stats.activeUsers}</p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <span className="text-slate-500 font-bold uppercase text-xs">Solicitudes Pendientes</span>
              <AlertCircle className="text-amber-500" size={24}/>
            </div>
            <p className="text-4xl font-black text-amber-600">{stats.pendingRequests}</p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <span className="text-slate-500 font-bold uppercase text-xs">Fiabilidad Promedio</span>
              <span className="text-2xl">📊</span>
            </div>
            <p className="text-4xl font-black text-emerald-600">{stats.avgReliability}%</p>
          </div>
        </div>

        {/* TABS */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex border-b border-slate-100">
            <button
              onClick={() => setSelectedTab('users')}
              className={`flex-1 py-6 px-8 font-bold uppercase text-sm transition-all ${
                selectedTab === 'users'
                  ? 'text-red-600 border-b-2 border-red-600'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              👥 Usuarios
            </button>
            <button
              onClick={() => setSelectedTab('requests')}
              className={`flex-1 py-6 px-8 font-bold uppercase text-sm transition-all ${
                selectedTab === 'requests'
                  ? 'text-red-600 border-b-2 border-red-600'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              📋 Solicitudes
            </button>
            <button
              onClick={() => setSelectedTab('analytics')}
              className={`flex-1 py-6 px-8 font-bold uppercase text-sm transition-all ${
                selectedTab === 'analytics'
                  ? 'text-red-600 border-b-2 border-red-600'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              📈 Analítica
            </button>
          </div>

          {/* CONTENIDO DE TABS */}
          <div className="p-8">
            {selectedTab === 'users' && (
              <div>
                <div className="flex gap-4 mb-8">
                  <div className="flex-1 relative">
                    <Search className="absolute left-4 top-3 text-slate-400" size={20}/>
                    <input
                      type="text"
                      placeholder="Buscar usuario por email o rol..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-red-50"
                    />
                  </div>
                  <button className="px-6 py-3 bg-slate-100 rounded-2xl font-bold text-slate-600 hover:bg-slate-200 transition flex items-center gap-2">
                    <Filter size={18}/> Filtros
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="text-left py-4 px-4 font-bold text-slate-500 uppercase text-xs">Email</th>
                        <th className="text-left py-4 px-4 font-bold text-slate-500 uppercase text-xs">Roles</th>
                        <th className="text-left py-4 px-4 font-bold text-slate-500 uppercase text-xs">Estado</th>
                        <th className="text-left py-4 px-4 font-bold text-slate-500 uppercase text-xs">Fiabilidad</th>
                        <th className="text-left py-4 px-4 font-bold text-slate-500 uppercase text-xs">Actividad</th>
                        <th className="text-left py-4 px-4 font-bold text-slate-500 uppercase text-xs">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map((u, idx) => (
                        <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50 transition">
                          <td className="py-4 px-4 font-bold">{u.email}</td>
                          <td className="py-4 px-4">
                            <div className="flex gap-2">
                              {u.rol.map((r: string, i: number) => (
                                <span key={i} className="text-xs font-bold bg-blue-50 text-blue-600 px-3 py-1 rounded-full">{r}</span>
                              ))}
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                              u.estado === 'activo' ? 'bg-green-50 text-green-600' : 'bg-amber-50 text-amber-600'
                            }`}>
                              {u.estado === 'activo' ? '✓ Activo' : '⏳ Pendiente'}
                            </span>
                          </td>
                          <td className="py-4 px-4 font-bold text-emerald-600">{u.fiabilidad}%</td>
                          <td className="py-4 px-4 font-bold">{u.actividad}</td>
                          <td className="py-4 px-4">
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleUserAction(u.id, 'approve')}
                                className="p-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition"
                                title="Aprobar"
                              >
                                <CheckCircle2 size={16}/>
                              </button>
                              <button
                                onClick={() => handleUserAction(u.id, 'reject')}
                                className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition"
                                title="Rechazar"
                              >
                                <XCircle size={16}/>
                              </button>
                              <button
                                onClick={() => handleUserAction(u.id, 'suspend')}
                                className="p-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition"
                                title="Suspender"
                              >
                                ⛔
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {selectedTab === 'requests' && (
              <div className="space-y-6">
                <div className="p-6 bg-amber-50 border border-amber-200 rounded-2xl">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-lg font-black text-amber-900">Nueva solicitud de {adminUsers[2]?.email}</h3>
                      <p className="text-sm text-amber-700 mt-2">Rol: Beneficiario | Fecha: {adminUsers[2]?.fecha_registro}</p>
                    </div>
                    <div className="flex gap-3">
                      <button onClick={() => handleUserAction(adminUsers[2]?.id, 'approve')} className="px-6 py-2 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 transition">Aprobar</button>
                      <button onClick={() => handleUserAction(adminUsers[2]?.id, 'reject')} className="px-6 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 transition">Rechazar</button>
                    </div>
                  </div>
                </div>

                {adminUsers.filter(u => u.estado === 'pendiente').length === 0 && (
                  <div className="text-center py-12">
                    <p className="text-slate-400 font-bold">✓ No hay solicitudes pendientes</p>
                  </div>
                )}
              </div>
            )}

            {selectedTab === 'analytics' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-slate-50 p-8 rounded-2xl border border-slate-100">
                  <h3 className="text-xl font-black mb-6">Distribución por Rol</h3>
                  <div className="space-y-4">
                    {['Voluntario', 'Donante', 'Beneficiario'].map((rol, idx) => {
                      const count = adminUsers.filter(u => u.rol.includes(rol)).length;
                      const percentage = Math.round((count / adminUsers.length) * 100);
                      return (
                        <div key={idx}>
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-bold text-slate-700">{rol}</span>
                            <span className="font-black text-red-600">{percentage}%</span>
                          </div>
                          <div className="w-full bg-slate-200 rounded-full h-2">
                            <div 
                              className="bg-red-600 h-2 rounded-full" 
                              style={{width: `${percentage}%`}}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-slate-50 p-8 rounded-2xl border border-slate-100">
                  <h3 className="text-xl font-black mb-6">Actividad Reciente</h3>
                  <div className="space-y-4">
                    {adminUsers.slice(0, 5).map((u, idx) => (
                      <div key={idx} className="flex justify-between items-center p-3 bg-white rounded-lg border border-slate-100">
                        <span className="font-bold text-sm text-slate-700">{u.email}</span>
                        <span className="text-xs font-black bg-blue-50 text-blue-600 px-3 py-1 rounded-full">{u.actividad} eventos</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

