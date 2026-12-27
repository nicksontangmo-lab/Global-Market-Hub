import React from 'react';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

export default function NotificationList(){
  const [notifications,setNotifications]=useState([]);
  useEffect(()=>{let current=true;supabase.from('notifications').select('*').order('created_at',{ascending:false}).limit(100).then(({data,error})=>{if(current)setNotifications(error?[]:data||[]);});return()=>{current=false;};},[]);
  async function markRead(notification){
    await supabase.from('notifications').update({is_read:true}).eq('id',notification.id).catch(()=>null);
    setNotifications(rows=>rows.map(row=>row.id===notification.id?{...row,is_read:true}:row));
  }
  if(!notifications.length)return null;
  return <aside className="notification-panel" aria-label="Notifications">{notifications.map(notification=><button type="button" key={notification.id} onClick={()=>markRead(notification)} className={notification.is_read?'notification read':'notification'}><b>{notification.title}</b><small>{notification.message}</small></button>)}</aside>;
}
