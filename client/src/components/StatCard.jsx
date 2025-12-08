const StatCard = ({ icon: Icon, label, value, color, delay }) => (
    <div 
        className="bg-white p-6 rounded-2xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] border border-slate-100 flex items-center gap-5 transition-transform hover:scale-[1.02]"
        style={{ animation: `fadeIn 0.5s ease-out ${delay}s forwards`, opacity: 0, transform: 'translateY(10px)' }}
    >
        <div className={`p-3.5 rounded-xl ${color} bg-opacity-10`}>
            <Icon size={24} className={color.replace('bg-', 'text-')} strokeWidth={1.5} />
        </div>
        <div>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mb-1">{label}</p>
            <p className="text-2xl font-serif text-slate-800">{value}</p>
        </div>
    </div>
);

export default StatCard;