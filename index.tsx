
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Fallback para ambiente sem process definido
// Fix: Property 'process' does not exist on type 'Window & typeof globalThis'.
if (typeof window !== 'undefined' && !(window as any).process) {
  (window as any).process = { env: {} };
}

// Tratamento de erro global para evitar página branca sem explicação
window.onerror = function(message, source, lineno, colno, error) {
  console.error("Erro Global Detectado:", message, "em", source, ":", lineno);
  const root = document.getElementById('root');
  if (root && root.innerHTML.includes('initial-loader')) {
    root.innerHTML = `
      <div style="padding: 40px; text-align: center; font-family: sans-serif;">
        <h2 style="color: #e11d48;">Erro de Inicialização</h2>
        <p style="color: #64748b;">Ocorreu um erro ao carregar o sistema. Por favor, atualize a página.</p>
        <pre style="background: #f1f5f9; padding: 10px; border-radius: 8px; font-size: 12px; display: inline-block; text-align: left;">${message}</pre>
        <br/><br/>
        <button onclick="window.location.reload()" style="background: #059669; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">
          Tentar Novamente
        </button>
      </div>
    `;
  }
  return false;
};

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Não foi possível encontrar o elemento root para montar a aplicação");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
