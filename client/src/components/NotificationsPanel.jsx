import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Bell, XCircle, CheckSquare } from 'lucide-react';

const NotificationsPanel = ({ showNotifications, setShowNotifications, onClose }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isShowing, setIsShowing] = useState(false);

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await axios.get('http://localhost:5000/api/appointments/notifications');
      console.log('Fetched notifications:', res.data);
      
      // Handle both old and new notification structures
      let notificationsData = res.data.notifications || res.data;
      
      // Ensure notificationsData is an array
      if (!Array.isArray(notificationsData)) {
        notificationsData = [];
      }
      
      // Filter to only show notifications with correct structure
      notificationsData = notificationsData.filter(notification => 
        notification.hasOwnProperty('userId') || 
        notification.hasOwnProperty('recipient') ||
        notification.hasOwnProperty('_id')
      );
      
      // Treat both 'email' and 'bulk_email' types as bulk email notifications
      notificationsData = notificationsData.map(notification => {
        if (notification.type === 'email') {
          return {...notification, type: 'bulk_email'};
        }
        return notification;
      });
      
      setNotifications(notificationsData);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
      // Set to empty array on error to prevent mapping errors
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  // Mark notification as read
  const markNotificationAsRead = async (notificationId) => {
    try {
      await axios.put(`http://localhost:5000/api/appointments/notifications/${notificationId}/read`);
      setNotifications(prev => prev.map(n => 
        n._id === notificationId ? {...n, read: true} : n
      ));
      // Refresh the notification count in the navbar
      window.dispatchEvent(new Event('notificationsUpdated'));
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      const unreadNotifications = notifications.filter(n => !n.read);
      await Promise.all(
        unreadNotifications.map(n => 
          axios.put(`http://localhost:5000/api/appointments/notifications/${n._id}/read`)
        )
      );
      setNotifications(prev => prev.map(n => ({...n, read: true})));
      // Refresh the notification count in the navbar
      window.dispatchEvent(new Event('notificationsUpdated'));
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  };

  // Fetch notifications when component mounts and set up polling
  useEffect(() => {
    fetchNotifications();
    
    // Set up polling interval to check for new notifications every 30 seconds
    const intervalId = setInterval(fetchNotifications, 30000);
    
    // Listen for manual refresh events
    const handleManualRefresh = () => fetchNotifications();
    window.addEventListener('notificationsUpdated', handleManualRefresh);
    
    // Clean up interval and event listener on component unmount
    return () => {
      clearInterval(intervalId);
      window.removeEventListener('notificationsUpdated', handleManualRefresh);
    };
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;
  console.log('Notifications state:', notifications);
  console.log('Unread count:', unreadCount);

  return (
    <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-50 relative">
      <div className="absolute top-0 right-0 p-4">
        <button 
          onClick={() => setIsShowing(!isShowing)}
          className="relative p-2 text-slate-500 hover:text-indigo-600 transition"
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </button>
      </div>
      
      <h3 className="font-serif font-bold text-slate-800 mb-1">Notifications</h3>
      <p className="text-sm text-slate-500 mb-4">Stay updated with your activity</p>
      
      {isShowing ? (
        <div className="space-y-3 max-h-60 overflow-y-auto">
          <div className="flex justify-between items-center mb-2">
            <h4 className="font-medium text-slate-800">Recent Notifications</h4>
            {unreadCount > 0 && (
              <button 
                onClick={markAllAsRead}
                className="text-xs text-indigo-600 hover:text-indigo-800"
              >
                Mark all as read
              </button>
            )}
          </div>
          
          {loading ? (
            <p className="text-slate-500 text-sm py-4 text-center">Loading notifications...</p>
          ) : notifications.length === 0 ? (
            <p className="text-slate-500 text-sm py-4 text-center">No notifications yet</p>
          ) : (
            notifications.map(notification => (
              <div 
                key={notification._id} 
                className={`p-3 rounded-xl border text-sm ${notification.read ? 'bg-slate-50 border-slate-100' : 'bg-indigo-50 border-indigo-100'}`}
              >
                <div className="flex justify-between">
                  <h4 className="font-medium text-slate-800">{notification.title}</h4>
                  {!notification.read && (
                    <button 
                      onClick={() => markNotificationAsRead(notification._id)}
                      className="text-xs text-indigo-600 hover:text-indigo-800"
                    >
                      Mark as read
                    </button>
                  )}
                </div>
                <p className="text-slate-600 mt-1">{notification.message}</p>
                <p className="text-xs text-slate-400 mt-2">
                  {new Date(notification.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))
          )}
        </div>
      ) : (
        <button 
          onClick={() => setIsShowing(true)}
          className="w-full text-left text-sm text-indigo-600 hover:text-indigo-800 font-medium"
        >
          View all notifications ({notifications.length})
        </button>
      )}
    </div>
  );
};

export default NotificationsPanel;