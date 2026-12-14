import { FormEvent, useState } from 'react';
import type { Locale } from '../config/i18n';

type SubmitStatus = 'idle' | 'sending' | 'success' | 'error';

export function ContactForm({ locale = 'pt-BR' }: { locale?: Locale }) {
  const isEn = locale === 'en';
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
          <label htmlFor="contact-name">{isEn ? 'Name' : 'Nome'}</label>
          <input
            id="contact-name"
            type="text"
            required
            placeholder={isEn ? 'Your name' : 'Seu nome'}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="contact-email">{isEn ? 'Email' : 'E-mail'}</label>
          <input
            id="contact-email"
            type="email"
            required
            placeholder={isEn ? 'you@example.com' : 'voce@exemplo.com'}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </div>

      <div className="form-field">
        <label htmlFor="contact-subject">{isEn ? 'Subject' : 'Assunto'}</label>
        <input
          id="contact-subject"
          type="text"
          required
          placeholder={isEn ? 'Project, internship, collaboration...' : 'Projeto, estágio, colaboração...'}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
      </div>

      <div className="form-field">
        <label htmlFor="contact-message">{isEn ? 'Message' : 'Mensagem'}</label>
        <textarea
          id="contact-message"
          rows={5}
          required
          placeholder={isEn ? 'Write your message...' : 'Escreva sua mensagem...'}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={status === 'sending'}>
          {status === 'sending'
            ? isEn
              ? 'Sending...'
              : 'Enviando...'
            : isEn
              ? 'Send message'
              : 'Enviar mensagem'}
        </button>
        <a className="btn btn-secondary" href="mailto:wescleyjnavarro@gmail.com">
          {isEn ? 'Open in email client' : 'Abrir no cliente de e-mail'}
        </a>
      </div>

      {status === 'success' && (
        <p className="form-status success" role="status">
          {isEn
            ? 'Message sent successfully to wescleyjnavarro@gmail.com.'
            : 'Mensagem enviada com sucesso para wescleyjnavarro@gmail.com.'}
        </p>
      )}
      {status === 'error' && (
        <p className="form-status error" role="alert">
          {isEn ? (
            <>
              Could not send via the form right now. Use the button next to it to email{' '}
              <strong>wescleyjnavarro@gmail.com</strong> directly.
            </>
          ) : (
            <>
              Não foi possível enviar pelo formulário agora. Use o botão ao lado para enviar direto
              para <strong>wescleyjnavarro@gmail.com</strong>.
            </>
          )}
        </p>
      )}
    </form>
  );
}
