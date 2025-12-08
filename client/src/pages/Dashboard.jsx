import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { AreaChart, Area, XAxis, Tooltip, ResponsiveContainer, YAxis } from 'recharts';
import { 
    TrendingUp, Zap, Shield, Heart, ArrowRight, Sparkles, Loader, FileText,
    Sun, Smile, Frown, Meh, Moon, PenTool, MessageCircle, Crown, Calendar, Clock, User, Download, ListChecks
} from 'lucide-react';

// Import Specialized Dashboards
import DoctorDashboard from './DoctorDashboard';
import AdminDashboard from './AdminDashboard';
import StatCard from '../components/StatCard';
import NotificationsPanel from '../components/NotificationsPanel';
//import { UpdateContext } from '../context/UpdateContext';

// --- SUB-COMPONENTS ---

const MoodButton = ({ icon: Icon, label, activeColor, isSelected, onClick }) => (
    <button 
        onClick={onClick}
        className={`
            group relative flex flex-col items-center justify-center p-5 rounded-2xl transition-all duration-500 ease-out
            ${isSelected 
                ? 'bg-white shadow-2xl shadow-indigo-200/50 scale-105 ring-1 ring-indigo-100' 
                : 'bg-white/40 hover:bg-white hover:shadow-lg hover:-translate-y-1 border border-transparent hover:border-white'
            }
        `}
    >
        <div className={`
            p-4 rounded-full mb-3 transition-all duration-300
            ${isSelected ? activeColor + ' text-white shadow-md' : 'bg-white text-slate-400 group-hover:text-indigo-600'}
        `}>
            <Icon size={26} strokeWidth={1.5} />
        </div>
        <span className={`text-sm font-medium tracking-wide transition-colors ${isSelected ? 'text-slate-800' : 'text-slate-500'}`}>{label}</span>
    </button>
);

const QuickAction = ({ to, icon: Icon, title, desc, gradient, delay }) => (
    <Link 
        to={to} 
        className="group relative overflow-hidden rounded-3xl bg-white p-1 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1"
        style={{ animation: `fadeIn 0.5s ease-out ${delay}s forwards`, opacity: 0, transform: 'translateY(10px)' }}
    >
        <div className={`absolute inset-0 opacity-0 group-hover:opacity-5 transition-opacity duration-500 ${gradient}`}></div>
        <div className="relative z-10 flex items-center p-5 gap-5">
            <div className={`p-4 rounded-2xl text-white shadow-lg ${gradient}`}>
                <Icon size={24} strokeWidth={1.5} />
            </div>
            <div className="flex-1">
                <h3 className="text-lg font-serif font-semibold text-slate-800 group-hover:text-indigo-900 transition-colors">{title}</h3>
                <p className="text-sm text-slate-400 font-light">{desc}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300 shadow-inner group-hover:shadow-lg">
                <ArrowRight size={16} />
            </div>
        </div>
    </Link>
);

const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#1e1b4b] text-white text-xs py-2 px-3 rounded-lg shadow-xl border border-indigo-500/30">
          <p className="font-bold mb-1">{payload[0].payload.day}</p>
          <p className="opacity-80">Mood Score: {payload[0].value}%</p>
        </div>
      );
    }
    return null;
};

// --- USER DASHBOARD LOGIC ---

const UserDashboard = () => {
    const auth = useContext(AuthContext);
    const [selectedMood, setSelectedMood] = useState(null);
    const [stats, setStats] = useState({ streak: 0, points: 0, entries: 0, mindfulMinutes: 0 });
    const [userName, setUserName] = useState("Friend");
    
    // Live Chart Data State
    const [chartData, setChartData] = useState([]); 
    
    const [loading, setLoading] = useState(true);
    const [reportStatus, setReportStatus] = useState("");
    const [reportSummary, setReportSummary] = useState(null);
    const [greeting, setGreeting] = useState("Good Morning");

    // Helper: Convert Word to Number (Emotional Rhythm Scoring)
    const getMoodScore = (moodName) => {
        const map = { "Joyful": 100, "Energetic": 80, "Calm": 60, "Neutral": 50, "Tired": 40, "Low": 30, "Sad": 20 };
        return map[moodName] || 50;
    };

    // Helper: Format Time
    const formatTime = (m) => {
        const h = Math.floor(m / 60);
        const min = Math.floor(m % 60);
        return h > 0 ? `${h}h ${min}m` : `${min}m`;
    };

    // 1. Time-based Greeting
    useEffect(() => {
        const hour = new Date().getHours();
        if (hour < 12) setGreeting("Good Morning");
        else if (hour < 18) setGreeting("Good Afternoon");
        else setGreeting("Good Evening");
    }, []);

    // 2. Fetch Data from Backend (Stats + Chart History)
    useEffect(() => {
        const loadData = async () => {
            try {
                if (!auth || !auth.token) throw new Error("No Auth Token");
                
                // A. Stats & Name
                const statsRes = await axios.get('http://localhost:5000/api/gamification/stats');
                setStats({ 
                    streak: statsRes.data.streak || 0, 
                    points: statsRes.data.points || 0, 
                    entries: statsRes.data.entries || 0,
                    mindfulMinutes: statsRes.data.mindfulMinutes || 0
                });
                if(statsRes.data.name) setUserName(statsRes.data.name.split(' ')[0]);

                // B. Mood History (Real Data!)
                const moodRes = await axios.get('http://localhost:5000/api/moods');
                
                // Process DB data into Chart format
                const formattedData = moodRes.data.map(m => ({
                    day: new Date(m.date).toLocaleDateString('en-US', { weekday: 'short' }),
                    mood: getMoodScore(m.mood),
                    originalMood: m.mood
                }));

                // If empty, show a baseline neutral line
                if (formattedData.length === 0) {
                    setChartData([{ day: 'Start', mood: 50, originalMood: 'Neutral' }]);
                } else {
                    setChartData(formattedData);
                }

            } catch (err) {
                // Silent error handling
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [auth]);

    // 3. Handle Mood Selection (Live Update)
    const handleMoodSelect = async (mood) => {
        setSelectedMood(mood);
        try {
             if (!auth || !auth.token) return;
            
            // A. Save to Backend
            const res = await axios.post('http://localhost:5000/api/moods', { mood });
            
            // B. Update Stats UI
            if(res.data.stats) {
                setStats(prev => ({ 
                    ...prev, 
                    streak: res.data.stats.streak, 
                    points: res.data.stats.points 
                }));
            }
            
            // C. Update Chart UI Instantly
            const newPoint = {
                day: 'Now',
                mood: getMoodScore(mood),
                originalMood: mood
            };
            
            setChartData(prev => {
                const newData = [...prev, newPoint];
                return newData.length > 7 ? newData.slice(newData.length - 7) : newData;
            });

        } catch (err) {
            console.error("Error saving mood:", err);
        }
    };

    // 4. Weekly Report Generator
    const handleGenerateReport = async () => {
        try {
            setReportStatus("Requesting...");
            
            // A. Trigger report generation on backend
            const triggerRes = await axios.post('http://localhost:5000/api/reports/generate');
            
            if(triggerRes.data.task_id) {
                setReportStatus("Processing...");
                
                // B. Poll for result every 2 seconds
                const pollForResult = async () => {
                    try {
                        const resultRes = await axios.get(`http://localhost:5000/api/reports/result/${triggerRes.data.task_id}`);
                        
                        if(resultRes.data.status === "SUCCESS") {
                            setReportStatus("Report Ready");
                            setReportSummary(resultRes.data.result);
                        } else if(resultRes.data.status === "FAILURE") {
                            setReportStatus("Failed");
                        } else {
                            // Still processing - poll again in 2 seconds
                            setTimeout(pollForResult, 2000);
                        }
                    } catch (err) {
                        setReportStatus("Failed");
                    }
                };
                
                // Start polling
                setTimeout(pollForResult, 2000);
            }
            
        } catch (err) {
            setReportStatus("Failed");
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 pt-24 pb-10">
                <div className="max-w-7xl mx-auto px-6 lg:px-8">
                    <div className="text-center py-20">
                        <Loader className="animate-spin h-12 w-12 mx-auto text-indigo-600" />
                        <p className="mt-4 text-slate-600">Loading your sanctuary...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 pt-24 pb-10">
            <div className="max-w-7xl mx-auto px-6 lg:px-8">
                
                {/* HEADER */}
                <div className="mb-12">
                    <h1 className="text-4xl md:text-5xl font-serif font-bold text-slate-900 mb-2">
                        {greeting}, <span className="text-indigo-600">{userName}</span>.
                    </h1>
                    <p className="text-slate-600 max-w-2xl">Continue your journey toward mental wellness. Track your progress, explore tools, and grow stronger each day.</p>
                </div>

                {/* STATS CARDS */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
                    <StatCard icon={TrendingUp} label="Streak" value={`${stats.streak || 0} Days`} color="text-amber-500 bg-amber-500" delay={0.1} />
                    <StatCard icon={Zap} label="Spirit Points" value={stats.points || 0} color="text-violet-500 bg-violet-500" delay={0.2} />
                    <StatCard icon={Heart} label="Mindful Minutes" value={formatTime(stats.mindfulMinutes || 0)} color="text-rose-500 bg-rose-500" delay={0.3} />
                    <StatCard icon={Crown} label="Level" value={Math.floor((stats.points || 0) / 100) + 1} color="text-emerald-500 bg-emerald-500" delay={0.4} />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    
                    {/* LEFT: Mood & Chart */}
                    <div className="lg:col-span-2 space-y-8">
                        {/* Mood Tracker */}
                        <div className="bg-white p-8 rounded-[2rem] shadow-[0_20px_40px_-12px_rgba(0,0,0,0.05)] border border-slate-50">
                            <div className="flex items-center justify-between mb-8">
                                <div>
                                    <h2 className="text-2xl text-slate-800 mb-1">How are you feeling?</h2>
                                    <p className="text-slate-400 font-light text-sm">Select to log your mood.</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                                <MoodButton icon={Smile} label="Joyful" activeColor="bg-emerald-500" isSelected={selectedMood === 'Joyful'} onClick={() => handleMoodSelect('Joyful')} />
                                <MoodButton icon={Zap} label="Energetic" activeColor="bg-amber-400" isSelected={selectedMood === 'Energetic'} onClick={() => handleMoodSelect('Energetic')} />
                                <MoodButton icon={Meh} label="Calm" activeColor="bg-sky-500" isSelected={selectedMood === 'Calm'} onClick={() => handleMoodSelect('Calm')} />
                                <MoodButton icon={Frown} label="Low" activeColor="bg-slate-400" isSelected={selectedMood === 'Low'} onClick={() => handleMoodSelect('Low')} />
                                <MoodButton icon={Moon} label="Tired" activeColor="bg-violet-400" isSelected={selectedMood === 'Tired'} onClick={() => handleMoodSelect('Tired')} />
                            </div>
                        </div>

                        {/* Chart */}
                        <div className="bg-gradient-to-br from-indigo-50 to-white p-8 rounded-[2rem] border border-indigo-50/50 shadow-sm relative">
                            <div className="flex justify-between items-end mb-8">
                                <div>
                                    <h2 className="text-2xl text-slate-800">Emotional Rhythm</h2>
                                    <p className="text-slate-500 font-light text-sm mt-1">Your mood flow this week</p>
                                </div>
                            </div>
                            <div className="h-64 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={chartData}>
                                        <defs>
                                            <linearGradient id="colorMood" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                                                <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                                            </linearGradient>
                                        </defs>
                                        {/* FIX: XAxis displays the calendar/days of the week */}
                                        <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} /> 
                                        <YAxis hide={true} domain={[0, 100]} />
                                        <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#6366f1', strokeWidth: 2, strokeDasharray: '5 5' }} />
                                        <Area 
                                            type="monotone" 
                                            dataKey="mood" 
                                            stroke="#6366f1" 
                                            strokeWidth={3} 
                                            fillOpacity={1} 
                                            fill="url(#colorMood)" 
                                            animationDuration={1500}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT: Tools & Report Status */}
                    <div className="space-y-5">
                        <h2 className="text-xl text-slate-800 px-2">Sanctuary Tools</h2>
                        
                        <QuickAction to="/journal" icon={PenTool} title="Journaling" desc="Reflect on your day" gradient="bg-gradient-to-r from-rose-400 to-orange-300" delay={0.5} />
                        <QuickAction to="/chat" icon={MessageCircle} title="AI Companion" desc="Safe space to talk" gradient="bg-gradient-to-r from-violet-600 to-indigo-600" delay={0.6} />
                        <QuickAction to="/breathing" icon={Sun} title="Breathing" desc="Restore balance" gradient="bg-gradient-to-r from-emerald-400 to-teal-500" delay={0.7} />

                        {/* Notifications Panel */}
                        <NotificationsPanel />

                        {/* Weekly Report Button/Status Display */}
                        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-50 mt-4 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                                <FileText size={60} className="text-indigo-600" />
                            </div>
                            <h3 className="font-serif font-bold text-slate-800 mb-1">Weekly Insight</h3>
                            <p className="text-sm text-slate-500 mb-4">Deep analysis by MindMend AI.</p>
                            
                            {/* 1. Button/Loading Status */}
                            <button 
                                onClick={handleGenerateReport}
                                disabled={reportStatus === "Processing..." || reportStatus === "Requesting..." || reportStatus === "Report Ready"}
                                className="w-full py-3 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2 
                                            bg-[#1e1b4b] text-white hover:bg-indigo-900 shadow-lg shadow-indigo-200 
                                            disabled:opacity-70 disabled:cursor-not-allowed"
                            >
                                {(reportStatus === "Processing..." || reportStatus === "Requesting...") ? <Loader className="animate-spin h-4 w-4" /> : <Sparkles size={16} />}
                                {reportStatus || "Generate Report"}
                            </button>

                            {/* 2. Final Report Output Card */}
                            {reportSummary && (
                                <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                                    <h4 className="text-sm font-bold text-emerald-600 flex items-center gap-2"><ListChecks size={16} /> Latest Summary:</h4>
                                    <p className="text-slate-700 text-sm italic">{reportSummary.summary}</p>
                                    {(reportSummary.report_link || reportSummary.reportLink) && (
                                        <a 
                                            href={reportSummary.report_link || reportSummary.reportLink} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="text-indigo-600 text-sm font-bold flex items-center gap-1 hover:underline"
                                        >
                                            View Full Report PDF <Download size={14} />
                                        </a>
                                    )}
                                </div>
                            )}
                            
                            {/* 3. Failed Status Message */}
                            {reportStatus === "Failed" && (
                                <p className="mt-4 text-sm text-rose-500 font-medium">Report generation failed. Please try again later.</p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- MASTER ROUTER (Wrapper Component) ---

const Dashboard = () => {
    // This component determines which dashboard to render based on role.
    const { role } = useContext(AuthContext);

    if (role === 'doctor') return <DoctorDashboard />;
    if (role === 'admin') return <AdminDashboard />;
    
    // Default fallback to UserDashboard
    return <UserDashboard />;
};

export default Dashboard;