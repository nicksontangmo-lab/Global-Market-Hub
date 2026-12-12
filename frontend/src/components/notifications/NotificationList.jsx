import React from 'react';
import { useEffect, useState } from 'react';
import { api } from '../../services/api';

export default function NotificationList(){
  const [notifications,setNotifications]=useState([]);
  useEffect(()=>{api('/notifications').then(setNotifications).catch(()=>setNotifications([]));},[]);
  async function markRead(notification){
    await api(`/notifications/${notification.id}/read`,{method:'PATCH'}).catch(()=>null);
    setNotifications(rows=>rows.map(row=>row.id===notification.id?{...row,is_read:true}:row));
  }
  if(!notifications.length)return null;
  return <aside className="notification-panel" aria-label="Notifications">{notifications.map(notification=><button type="button" key={notification.id} onClick={()=>markRead(notification)} className={notification.is_read?'notification read':'notification'}><b>{notification.title}</b><small>{notification.message}</small></button>)}</aside>;
}
