import { FormEvent, useState } from 'react';
import type { Locale } from '../config/i18n';

type SubmitStatus = 'idle' | 'sending' | 'success' | 'error';

export function ContactForm({ locale = 'pt-BR' }: { locale?: Locale }) {
  const isEn = locale === 'en';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honey, setHoney] = useState('');
  const [status, setStatus] = useState<SubmitStatus>('idle');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // "required" aceita só espaços, e o servidor recusaria com um erro genérico.
    const form = event.currentTarget;
    const blank = Array.from(form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[required]')).find(
      (field) => !field.value.trim(),
    );
    if (blank) {
      blank.setCustomValidity(isEn ? 'Fill in this field.' : 'Preencha este campo.');
      blank.addEventListener('input', () => blank.setCustomValidity(''), { once: true });
      blank.reportValidity();
      return;
    }

    setStatus('sending');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name,
          email,
          subject,
          message,
          _honey: honey,
        }),
        signal: controller.signal,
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
    } finally {
      clearTimeout(timeoutId);
    }
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit}>
      <input
        type="text"
        name="_honey"
        value={honey}
        onChange={(e) => setHoney(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{ display: 'none' }}
      />
      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="contact-name">{isEn ? 'Name' : 'Nome'}</label>
          <input
            id="contact-name"
            type="text"
            autoComplete="name"
            maxLength={120}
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
            autoComplete="email"
            maxLength={200}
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
          maxLength={200}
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
          maxLength={5000}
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
        <a className="btn btn-secondary" href="mailto:contato@wescley.dev">
          {isEn ? 'Open in email client' : 'Abrir no cliente de e-mail'}
        </a>
      </div>

      {status === 'success' && (
        <p className="form-status success" role="status">
          {isEn
            ? 'Message sent successfully to contato@wescley.dev.'
            : 'Mensagem enviada com sucesso para contato@wescley.dev.'}
        </p>
      )}
      {status === 'error' && (
        <p className="form-status error" role="alert">
          {isEn ? (
            <>
              Could not send via the form right now. Use the button next to it to email{' '}
              <strong>contato@wescley.dev</strong> directly.
            </>
          ) : (
            <>
              Não foi possível enviar pelo formulário agora. Use o botão ao lado para enviar direto
              para <strong>contato@wescley.dev</strong>.
            </>
          )}
        </p>
      )}
    </form>
  );
}
