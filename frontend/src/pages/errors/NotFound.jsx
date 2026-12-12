import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return <main className="section"><h2>Page not found</h2><Link className="button" to="/">Back to marketplace</Link></main>;
}
