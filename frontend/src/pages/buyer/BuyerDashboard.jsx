import React from 'react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';

export default function BuyerDashboard() {
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    api('/buyer/dashboard')
      .then(setData)
      .catch(error => setMessage(error.message));
  }, []);

  const enquiries = data?.enquiries || [];
  const sales = data?.sales || [];

  return (
    <main className="section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">BUYER ACCOUNT</span>
          <h2>My dashboard</h2>
        </div>
        <Link className="outline" to="/catalogue">Browse marketplace</Link>
      </div>

      {message && <p className="notice" role="alert">{message}</p>}

      {data && (
        <>
          <div className="panel">
            <h3>Account</h3>
            <p><b>{data.profile.full_name || 'Buyer'}</b></p>
            <p className="muted">{data.profile.email}</p>
          </div>

          <div className="stats">
            <div className="stat">
              <small>Enquiries</small>
              <strong>{enquiries.length}</strong>
            </div>
            <div className="stat">
              <small>Open enquiries</small>
              <strong>{enquiries.filter(enquiry => !['confirmed', 'closed', 'rejected'].includes(enquiry.status)).length}</strong>
            </div>
            <div className="stat">
              <small>Confirmed sales</small>
              <strong>{sales.filter(sale => sale.status === 'confirmed').length}</strong>
            </div>
          </div>

          <div className="two-col">
            <section className="panel">
              <h3>Recent enquiries</h3>
              {enquiries.map(enquiry => (
                <article className="list-row" key={enquiry.id}>
                  <div>
                    <b>{enquiry.product?.name || 'General enquiry'}</b>
                    <small>Quantity: {enquiry.quantity}</small>
                    <p>{enquiry.message}</p>
                  </div>
                  <span className="pill">{enquiry.status}</span>
                </article>
              ))}
              {!enquiries.length && <p className="muted">You have not sent any enquiries yet.</p>}
            </section>

            <section className="panel">
              <h3>Purchase history</h3>
              {sales.map(sale => (
                <article className="list-row" key={sale.id}>
                  <div>
                    <b>{Number(sale.sale_amount).toLocaleString()} {sale.currency}</b>
                    <small>{sale.items?.length || 0} item(s) - {new Date(sale.created_at).toLocaleString()}</small>
                  </div>
                  <span className="pill">{sale.status}</span>
                </article>
              ))}
              {!sales.length && <p className="muted">No purchases have been confirmed yet.</p>}
            </section>
          </div>
        </>
      )}
    </main>
  );
}
