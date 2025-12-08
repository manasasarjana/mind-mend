import { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import axios from 'axios';
import { Mail, Lock, ArrowRight, Stethoscope } from 'lucide-react';

const DoctorLogin = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Send role information to ensure we're authenticating a doctor
      const res = await axios.post('http://localhost:5000/api/auth/doctor-login', {
        ...formData,
        role: 'doctor'
      });
      
      if (res.data.role === 'doctor') {
        login(res.data.token, res.data.role);
        navigate('/doctor-dashboard');
      } else {
        setError('Access denied. Doctor credentials required.');
      }
    } catch (err) {
      setError(err.response?.data?.msg || 'Doctor login failed');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f9ff] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-sky-100/40 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/2"></div>
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-emerald-50/60 rounded-full blur-[80px] translate-y-1/2 -translate-x-1/3"></div>

      <div className="max-w-md w-full bg-white/80 backdrop-blur-xl rounded-[2.5rem] shadow-2xl shadow-sky-100/50 p-10 border border-white relative z-10 animate-fade-in">
        <div className="text-center mb-10">
          <div className="inline-flex p-3 bg-sky-50 rounded-2xl mb-4 text-sky-600">
            <Stethoscope size={24} />
          </div>
          <h2 className="text-3xl font-serif font-bold text-slate-800">Doctor Portal</h2>
          <p className="text-slate-500 mt-2">Professional healthcare access</p>
        </div>

        {error && <div className="bg-rose-50 text-rose-600 p-4 rounded-xl mb-6 text-sm text-center border border-rose-100">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 pl-2">Doctor Email</label>
            <div className="relative group">
              <Mail className="absolute left-4 top-3.5 h-5 w-5 text-slate-400 group-focus-within:text-sky-500 transition-colors" />
              <input
                type="email"
                required
                className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-sky-100 focus:border-sky-500 outline-none transition text-slate-700"
                placeholder="doctor@mindmend.com"
                onChange={(e) => setFormData({...formData, email: e.target.value})}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 pl-2">Doctor Password</label>
            <div className="relative group">
              <Lock className="absolute left-4 top-3.5 h-5 w-5 text-slate-400 group-focus-within:text-sky-500 transition-colors" />
              <input
                type="password"
                required
                className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-sky-100 focus:border-sky-500 outline-none transition text-slate-700"
                placeholder="••••••••"
                onChange={(e) => setFormData({...formData, password: e.target.value})}
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-[#0ea5e9] text-white py-4 rounded-xl font-bold hover:bg-sky-700 transition shadow-lg shadow-sky-100/20 flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {loading ? 'Verifying Credentials...' : <>Access Doctor Portal <ArrowRight className="h-5 w-5" /></>}
          </button>
        </form>

        <p className="mt-8 text-center text-slate-500 text-sm">
          Return to <Link to="/login" className="text-sky-600 font-bold hover:underline">Main Login</Link>
        </p>
      </div>
    </div>
  );
};

export default DoctorLogin;