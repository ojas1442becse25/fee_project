import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, ExternalLink, Mail, MessageSquare, Send, Sparkles } from 'lucide-react';
import FormField from '../../components/ui/FormField';
import Button from '../../components/ui/Button';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { EMAIL_RE } from '../../services/accountService';
import Footer from '../../components/home/Footer';
import './StaticPages.css';

const CONTACT_EMAIL = 'support@avenza.edu';

export default function Contact() {
  useDocumentTitle('Contact Us | Avenza');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });

  const [errors, setErrors] = useState({});
  const [draftUrl, setDraftUrl] = useState('');

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) {
      errs.name = 'Please enter your name.';
    }
    if (!formData.email.trim()) {
      errs.email = 'Please enter your email address.';
    } else if (!EMAIL_RE.test(formData.email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!formData.subject.trim()) {
      errs.subject = 'Please provide a subject.';
    }
    if (!formData.message.trim()) {
      errs.message = 'Please enter your message.';
    } else if (formData.message.trim().length < 10) {
      errs.message = 'Message must be at least 10 characters.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleChange = (field, value) => {
    setDraftUrl('');
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const { name, email, subject, message } = formData;
    const body = `${message.trim()}\r\n\r\n${name.trim()}\r\n${email.trim()}`;
    setDraftUrl(
      `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject.trim())}&body=${encodeURIComponent(body)}`
    );
  };

  return (
    <div className="static-page page-backdrop">
      <div className="page-grid-overlay" aria-hidden="true" />

      <div className="container contact-container">
        <motion.header
          className="static-hero"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <span className="eyebrow-pill">
            <MessageSquare size={13} />
            <span>Contact &amp; Advising</span>
          </span>
          <h1 className="static-hero-title">Get in Touch</h1>
          <p className="static-hero-sub">
            Have a question about your assessment, career roadmap, or academic prerequisites? Prepare an email draft here and launch it directly in your mail app.
          </p>
        </motion.header>

        <div className="contact-layout-grid">
          <aside className="contact-info-card surface-card" aria-label="Contact channels">
            <span className="pane-tag">Direct Channels</span>
            <h2>Write to AVENZA</h2>
            <p className="contact-lead">
              Because AVENZA currently runs entirely in your browser without a remote server, submitting this form prepares a clean pre-filled email draft for your default email client.
            </p>

            <div className="contact-channel-list">
              <div className="contact-channel-item">
                <span className="channel-icon">
                  <Mail size={18} />
                </span>
                <div>
                  <small>Platform Support</small>
                  <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
                </div>
              </div>

              <div className="contact-channel-item">
                <span className="channel-icon">
                  <Sparkles size={18} />
                </span>
                <div>
                  <small>Academic Advising</small>
                  <a href="mailto:advisors@avenza.edu">advisors@avenza.edu</a>
                </div>
              </div>
            </div>

            <div className="contact-quick-links">
              <span>Looking for quick answers?</span>
              <Link to="/faq" className="contact-faq-link">
                Browse Frequently Asked Questions →
              </Link>
            </div>
          </aside>

          <section className="contact-form-card surface-card" aria-labelledby="message-heading">
            <h2 id="message-heading">Prepare a Message</h2>
            <form onSubmit={handleSubmit} noValidate>
              <div className="contact-form-row">
                <FormField
                  id="contact-name"
                  label="Your Name"
                  required
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  error={errors.name}
                />

                <FormField
                  id="contact-email"
                  label="Email Address"
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  placeholder="you@example.com"
                  error={errors.email}
                />
              </div>

              <FormField
                id="contact-subject"
                label="Subject"
                required
                value={formData.subject}
                onChange={(e) => handleChange('subject', e.target.value)}
                placeholder="e.g. Question regarding PCM Career Roadmap"
                error={errors.subject}
              />

              <FormField
                id="contact-message"
                label="Message"
                type="textarea"
                required
                value={formData.message}
                onChange={(e) => handleChange('message', e.target.value)}
                placeholder="Write your question or feedback here..."
                error={errors.message}
              />

              <Button type="submit" icon={Send} style={{ width: '100%' }}>
                Prepare Email Draft
              </Button>
            </form>

            {draftUrl && (
              <motion.div
                className="contact-draft-banner"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                role="status"
              >
                <div className="draft-banner-copy">
                  <CheckCircle2 size={18} />
                  <span>Your email draft is ready to open, review, and send in your email app.</span>
                </div>
                <a className="btn btn-secondary btn-sm" href={draftUrl}>
                  <span>Open Email Draft</span>
                  <ExternalLink size={14} />
                </a>
              </motion.div>
            )}
          </section>
        </div>
      </div>

      <Footer />
    </div>
  );
}
