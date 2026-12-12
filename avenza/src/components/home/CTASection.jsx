import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Compass, Sparkles } from 'lucide-react';
import { demoLoaded } from '../../store/appSlice';
import './CTASection.css';

export default function CTASection() {
  const dispatch = useDispatch();

  return (
    <section className="cta-section" aria-label="Start Career Discovery">
      <div className="container">
        <motion.div
          className="cta-card"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.45 }}
        >
          <div className="cta-ambient-glow" aria-hidden="true" />
          <div className="cta-inner">
            <span className="eyebrow-pill">
              <Sparkles size={12} />
              <span>Ready to explore?</span>
            </span>

            <h2 className="cta-title">
              Turn curiosity into a clear career plan.
            </h2>

            <p className="cta-text">
              Complete the six-step assessment to generate personalized match scores, skill breakdowns, and sequenced roadmaps across 14 careers—completely free in your browser.
            </p>

            <div className="cta-action-row">
              <Link to="/career-discovery" className="btn btn-primary btn-lg">
                <span>Start Free Assessment</span>
                <ArrowRight size={18} />
              </Link>
              <Link
                to="/career-recommendations"
                className="btn btn-secondary btn-lg"
                onClick={() => dispatch(demoLoaded())}
              >
                <Compass size={18} />
                <span>Preview Sample Results</span>
              </Link>
            </div>

            <div className="cta-guarantees">
              <span className="guarantee-item">
                <CheckCircle2 size={15} />
                No sign-up required to assess
              </span>
              <span className="guarantee-item">
                <CheckCircle2 size={15} />
                Auto-saved draft progress
              </span>
              <span className="guarantee-item">
                <CheckCircle2 size={15} />
                Compare careers side by side
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
