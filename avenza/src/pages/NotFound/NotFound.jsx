import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Compass, Home, Layers } from 'lucide-react';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import './NotFound.css';

const NotFound = ({ message }) => {
  useDocumentTitle('Page not found | Avenza');

  return (
    <div className="notfound-page page-backdrop">
      <div className="page-grid-overlay" aria-hidden="true" />

      <motion.div
        className="notfound-card surface-card"
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4 }}
      >
        <div className="notfound-icon">
          <Compass size={42} />
        </div>

        <span className="eyebrow-pill">Route Not Found</span>
        <h1 className="notfound-code">404</h1>
        <h2 className="notfound-title">We couldn&apos;t locate that pathway</h2>
        <p className="notfound-text">
          {message || "The page you requested doesn't exist or may have moved."}
        </p>

        <div className="notfound-actions">
          <Link to="/" className="btn btn-primary">
            <Home size={17} />
            <span>Back to Home</span>
          </Link>
          <Link to="/career-discovery" className="btn btn-secondary">
            <ArrowLeft size={17} />
            <span>Career Discovery</span>
          </Link>
          <Link to="/#career-library" className="btn btn-ghost">
            <Layers size={17} />
            <span>Browse Careers</span>
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default NotFound;
