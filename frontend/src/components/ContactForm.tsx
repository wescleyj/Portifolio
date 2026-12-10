import { FormEvent, useState } from 'react';

type SubmitStatus = 'idle' | 'sending' | 'success' | 'error';

export function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<SubmitStatus>('idle');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('sending');

    try {
      const response = await fetch('https://formsubmit.co/ajax/wescleyjnavarro@gmail.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name,
          email,
          _subject: subject || `Contato via wescley.dev — ${name}`,
          message,
        }),
      });

      if (!response.ok) {
        throw new Error('Falha no envio');
      }

      setStatus('success');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      setStatus('error');
    }
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="contact-name">Nome</label>
          <input
            id="contact-name"
            type="text"
            required
            placeholder="Seu nome"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="contact-email">E-mail</label>
          <input
            id="contact-email"
            type="email"
            required
            placeholder="voce@exemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </div>

      <div className="form-field">
        <label htmlFor="contact-subject">Assunto</label>
        <input
          id="contact-subject"
          type="text"
          required
          placeholder="Projeto, estágio, colaboração..."
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
      </div>

      <div className="form-field">
        <label htmlFor="contact-message">Mensagem</label>
        <textarea
          id="contact-message"
          rows={5}
          required
          placeholder="Escreva sua mensagem..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={status === 'sending'}>
          {status === 'sending' ? 'Enviando...' : 'Enviar mensagem'}
        </button>
        <a className="btn btn-secondary" href="mailto:wescleyjnavarro@gmail.com">
          Abrir no cliente de e-mail
        </a>
      </div>

      {status === 'success' && (
        <p className="form-status success" role="status">
          Mensagem enviada com sucesso para wescleyjnavarro@gmail.com.
        </p>
      )}
      {status === 'error' && (
        <p className="form-status error" role="alert">
          Não foi possível enviar pelo formulário agora. Use o botão ao lado para enviar direto para{' '}
          <strong>wescleyjnavarro@gmail.com</strong>.
        </p>
      )}
    </form>
  );
}
