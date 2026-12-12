import { useEffect } from 'react';
import { supabase } from './utils/supabase';

function App() {
  useEffect(() => {
    supabase.from('products').select('*').then(({ data, error }) => {
      console.log(data, error);
    });
  }, []);

  return <h1>Global Market Hub</h1>;
}

export default App;
