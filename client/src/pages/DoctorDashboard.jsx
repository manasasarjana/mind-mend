import { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { UpdateContext } from '../context/UpdateContext'; 
import axios from 'axios';
import { Link } from 'react-router-dom'; // Add Link import

// Icons
import { 
  LogOut, Loader, AlertTriangle, Calendar, RefreshCw, Clock, CheckCircle, XCircle, User, Activity
} from 'lucide-react';

// Components
import StatCard from "../components/StatCard";

const DoctorDashboard = () => {
  const { logout } = useContext(AuthContext);
  const { updateCounter } = useContext(UpdateContext); 
  
  // State for Dynamic Data
  const [userName, setUserName] = useState('');
  const [highRiskPatients, setHighRiskPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [stats, setStats] = useState({ 
    totalPatients: '...',
    appointmentsToday: '...',
    pendingAppointments: '...'
  });

  // EFFECT: Fetch Data on Load and Polling
  useEffect(() => {
    const fetchDoctorData = async () => {
      setLoading(true);
      try {
        // Fetch user's name and stats
        const userRes = await axios.get('http://localhost:5000/api/user/stats');
        setUserName(userRes.data.name.split(' ')[0]);
        
        // Fetch high-risk patients
        const patientsRes = await axios.get('http://localhost:5000/api/doctor/patients');
        setHighRiskPatients(patientsRes.data.filter(p => p.status === "High Risk"));
        
        // Fetch stats
        const appointmentsRes = await axios.get('http://localhost:5000/api/appointments/my-schedule');
        const allAppointments = appointmentsRes.data;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const appointmentsToday = allAppointments.filter(appt => {
          const apptDate = new Date(appt.dateTime);
          apptDate.setHours(0, 0, 0, 0);
          return apptDate.getTime() === today.getTime();
        }).length;
        
        const pendingAppointments = allAppointments.filter(appt => appt.status === 'pending').length;
        
        setStats({
          totalPatients: patientsRes.data.length,
          appointmentsToday,
          pendingAppointments
        });
      } catch (err) {
        console.error("Failed to fetch doctor data:", err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchDoctorData();
    
    // Set up polling interval
    const intervalId = setInterval(fetchDoctorData, 30000); 
    return () => clearInterval(intervalId);
  }, [updateCounter]); 

  // Fetch appointments separately with its own loading state
  useEffect(() => {
    fetchAppointments();
  }, [updateCounter]);

  const fetchAppointments = async () => {
    setAppointmentsLoading(true);
    try {
      const res = await axios.get('http://localhost:5000/api/appointments/my-schedule');
      setAppointments(res.data);
    } catch (err) {
      console.error("Failed to fetch appointments:", err);
    } finally {
      setAppointmentsLoading(false);
    }
  };
  
  const updateAppointmentStatus = async (appointmentId, status) => {
    try {
      const res = await axios.put(`http://localhost:5000/api/appointments/${appointmentId}/status`, { status });
      
      // Update appointment in the list
      setAppointments(prev => prev.map(app => 
        app._id === appointmentId ? res.data : app
      ));
      
      alert(`Appointment ${status} successfully!`);
    } catch (err) {
      console.error('Appointment status update error:', err);
      const errorMsg = err.response?.data?.msg || err.message || `Failed to update appointment to ${status}`;
      alert(`Error: ${errorMsg}`);
    }
  };

  // Fetch data on mount, when updateCounter changes, and every 60s (polling)
  useEffect(() => {
    const intervalId = setInterval(() => {
      fetchAppointments();
    }, 60000);
    
    return () => clearInterval(intervalId);
  }, []);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#0f172a]">
      <Loader className="animate-spin h-8 w-8 text-indigo-500" />
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pt-32 animate-fade-in space-y-10">
      
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/10 text-indigo-500 rounded-full text-sm font-bold mb-4">
            <Activity size={12} /> Medical Portal
          </div>
          <h1 className="text-4xl font-serif text-slate-800">
            Dr. {userName || "Psychiatrist"}
          </h1>
          <p className="text-slate-500 mt-1 font-light">Your insights change lives.</p>
        </div>
        <button onClick={logout} className="flex items-center gap-2 text-rose-500 hover:text-rose-700 font-medium transition px-4 py-2 rounded-lg hover:bg-rose-50">
          <LogOut size={18} /> Sign Out
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          icon={User} 
          label="Total Patients" 
          value={loading ? '...' : stats.totalPatients} 
          color="text-indigo-500 bg-indigo-500" 
          delay={0} 
        />
        <StatCard 
          icon={Calendar} 
          label="Appointments Today" 
          value={loading ? '...' : stats.appointmentsToday} 
          color="text-emerald-500 bg-emerald-500" 
          delay={0.1} 
        />
        <StatCard 
          icon={Clock} 
          label="Pending Requests" 
          value={loading ? '...' : stats.pendingAppointments} 
          color="text-amber-500 bg-amber-500" 
          delay={0.2} 
        />
      </div>

      {/* Priority Alerts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-white rounded-[2rem] p-8 shadow-sm border border-slate-50 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-5"><AlertTriangle size={100} className="text-rose-500" /></div>
          <h2 className="text-xl font-serif font-bold text-slate-800 mb-6 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
            Priority Patient Alerts ({highRiskPatients.length})
          </h2>
          <div className="space-y-4">
            {loading ? (
              <p className="text-center text-slate-500 py-4 flex items-center justify-center gap-2"><Loader size={16} className="animate-spin" /> Loading alerts...</p>
            ) : highRiskPatients.length > 0 ? (
              highRiskPatients.slice(0, 3).map(patient => (
                <div key={patient._id} className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex justify-between items-center">
                  <div>
                    <p className="font-medium text-slate-800">{patient.name}</p>
                    <p className="text-sm text-rose-600 font-medium">High Risk Detected</p>
                  </div>
                  <Link to={`/doctor/patient/${patient._id}`} className="text-sm bg-rose-500 text-white px-3 py-1.5 rounded-lg hover:bg-rose-600 transition font-medium">
                    Review Case
                  </Link>
                </div>
              ))
            ) : (
              <p className="text-center text-slate-500 py-4">No high-risk patients at this time.</p>
            )}
          </div>
        </div>
        
        <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-slate-50 flex flex-col">
          <h3 className="font-serif font-bold text-slate-800 mb-1">Patient Engagement</h3>
          <p className="text-sm text-slate-500 mb-6">Your impact this week</p>
          
          <div className="flex-1 flex flex-col justify-center items-center">
            <div className="relative w-40 h-40 mb-6">
              <svg className="w-full h-full" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="45" fill="none" stroke="#e2e8f0" strokeWidth="8" />
                <circle 
                  cx="50" 
                  cy="50" 
                  r="45" 
                  fill="none" 
                  stroke="#4f46e5" 
                  strokeWidth="8" 
                  strokeLinecap="round"
                  strokeDasharray="283" 
                  strokeDashoffset="56.6"
                  transform="rotate(-90 50 50)"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-slate-800">80%</span>
                <span className="text-xs text-slate-500">Engagement</span>
              </div>
            </div>
            
            <div className="space-y-3 w-full">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Weekly Sessions</span>
                <span className="font-medium text-slate-800">24/30</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Messages Responded</span>
                <span className="font-medium text-slate-800">18/20</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* APPOINTMENT MANAGEMENT SECTION */}
      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-xl font-serif font-bold text-slate-800 flex items-center gap-2">
            <Calendar size={20} />
            Appointment Schedule
          </h2>
          <button 
            onClick={fetchAppointments}
            className="text-sm text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1"
          >
            <RefreshCw size={14} className={appointmentsLoading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
        
        {appointmentsLoading ? (
          <div className="p-8 text-center text-slate-500">
            <Loader className="animate-spin h-6 w-6 mx-auto mb-2" />
            Loading appointments...
          </div>
        ) : appointments.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            <Calendar size={32} className="mx-auto mb-3 opacity-50" />
            <p>No appointments scheduled yet.</p>
            <p className="text-sm mt-1">Your schedule will appear here when patients book appointments.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {appointments.map(appointment => (
              <div key={appointment._id} className="p-6 flex justify-between items-center hover:bg-slate-50 transition">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-800 flex items-center justify-center font-bold">
                      {appointment.userId?.name?.[0] || 'U'}
                    </div>
                    <span className="font-medium text-slate-800">{appointment.userId?.name || 'Unknown User'}</span>
                    <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase ${{
                      pending: 'bg-amber-100 text-amber-800',
                      accepted: 'bg-emerald-100 text-emerald-800',
                      completed: 'bg-blue-100 text-blue-800',
                      cancelled: 'bg-rose-100 text-rose-800'
                    }[appointment.status] || 'bg-slate-100 text-slate-800'}`}>
                      {appointment.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 mt-1">
                    {new Date(appointment.dateTime).toLocaleDateString()} at {new Date(appointment.dateTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </p>
                  {appointment.notes && (
                    <p className="text-sm text-slate-600 mt-2 italic">"{appointment.notes}"</p>
                  )}
                </div>
                <div className="flex gap-2">
                  {appointment.status === 'pending' && (
                    <>
                      <button 
                        onClick={() => updateAppointmentStatus(appointment._id, 'accepted')}
                        className="flex items-center gap-1 bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-emerald-600 transition"
                      >
                        <CheckCircle size={14} />
                        Accept
                      </button>
                      <button 
                        onClick={() => updateAppointmentStatus(appointment._id, 'cancelled')}
                        className="flex items-center gap-1 bg-rose-500 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-rose-600 transition"
                      >
                        <XCircle size={14} />
                        Decline
                      </button>
                    </>
                  )}
                  {appointment.status === 'accepted' && (
                    <button 
                      onClick={() => updateAppointmentStatus(appointment._id, 'completed')}
                      className="flex items-center gap-1 bg-blue-500 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-600 transition"
                    >
                      <CheckCircle size={14} />
                      Complete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DoctorDashboard;