'use client';

import { useEffect, useState } from 'react';
import SwaggerUI from 'swagger-ui-react';
import 'swagger-ui-react/swagger-ui.css';

export default function ApiDocsPage() {
  const [spec, setSpec] = useState<Record<string, any> | null>(null);

  useEffect(() => {
    fetch('/api/swagger')
      .then((res) => res.json())
      .then((data) => setSpec(data));
  }, []);

  if (!spec) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          fontFamily: 'Inter, sans-serif',
          fontSize: '1.2rem',
          color: '#555',
        }}
      >
        Loading API Docs...
      </div>
    );
  }

  return (
    <div style={{ padding: '1rem' }}>
      <SwaggerUI spec={spec} />
    </div>
  );
}
