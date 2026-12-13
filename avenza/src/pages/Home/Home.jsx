import { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowRight, Compass, Layers, Sliders } from 'lucide-react';
import { fetchCareerStats } from '../../services/careerService';
import MatchPreviewSection from '../../components/home/MatchPreviewSection';
import CareerCategories from '../../components/home/CareerCategories';
import RoadmapShowcase from '../../components/home/RoadmapShowcase';
import FeaturesSection from '../../components/home/FeaturesSection';
import CTASection from '../../components/home/CTASection';
import Footer from '../../components/home/Footer';
import './Home.css';

const CareerGalaxy3D = lazy(() => import('../../components/home/CareerGalaxy3D'));

export default function Home() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let active = true;
    fetchCareerStats()
      .then((data) => { if (active) setStats(data); })
      .catch(() => { /* The hero falls back to neutral placeholders. */ });
    return () => { active = false; };
  }, []);

  const telemetry = [
    {
      id: 'roadmaps',
      icon: Layers,
      value: stats?.careerCount ? `${stats.careerCount} Roadmaps` : '— Roadmaps',
      label: stats?.roadmapStepCount
        ? `${stats.roadmapStepCount} guided steps`
        : 'Career Roadmaps',
    },
    {
      id: 'factors',
      icon: Sliders,
      value: stats?.matchingFactorCount ? `${stats.matchingFactorCount} Factors` : '5 Factors',
      label: 'Matching Factors',
    },
    {
      id: 'steps',
      icon: Compass,
      value: stats?.assessmentStepCount ? `${stats.assessmentStepCount} Steps` : '6 Steps',
      label: 'Assessment Steps',
    },
  ];

  return (
    <div className="home-page page-backdrop">
      <div className="page-grid-overlay" aria-hidden="true" />

      {/* Hero Section */}
      <section className="home-hero" aria-label="Hero">
        <div className="hero-ambient-spotlight" aria-hidden="true" />
        <div className="container hero-grid">
          <motion.div
            className="hero-copy-col"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="eyebrow-pill">
              <span className="eyebrow-dot" aria-hidden="true" />
              <span>Career Discovery &amp; Pathway Intelligence</span>
            </div>

            <h1 className="hero-headline">
              Discover your potential.{' '}
              <span className="hero-headline-accent">Design your future.</span>
            </h1>

            <p className="hero-subcopy">
              Connect your academic stream, genuine interests, and core strengths to real career trajectories. Explore transparent compatibility scores and step-by-step roadmaps built for students.
            </p>

            <div className="hero-cta-group">
              <Link to="/career-discovery" className="btn btn-primary btn-lg">
                <span>Start Free Assessment</span>
                <ArrowRight size={18} />
              </Link>
              <a href="#career-library" className="btn btn-secondary btn-lg">
                <span>Explore Careers</span>
                <ArrowDownRight size={18} />
              </a>
            </div>

            <div className="hero-telemetry-strip">
              {telemetry.map(({ id, icon: Icon, value, label }) => (
                <div key={id} className="telemetry-item">
                  <span className="telemetry-icon" aria-hidden="true">
                    <Icon size={17} />
                  </span>
                  <div className="telemetry-copy">
                    <strong>{value}</strong>
                    <span>{label}</span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <div className="hero-galaxy-col">
            <Suspense fallback={<div className="career-galaxy-stage" aria-hidden="true" />}>
              <CareerGalaxy3D />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Live Interactive Matching Engine Simulator */}
      <MatchPreviewSection />

      {/* Career catalogue preview (server-backed) */}
      <CareerCategories />

      {/* 3-Step Flow + Interactive Milestone Tree */}
      <RoadmapShowcase />

      {/* Asymmetric Bento Platform Architecture */}
      <FeaturesSection />

      {/* Closing CTA */}
      <CTASection />

      {/* Footer */}
      <Footer />
    </div>
  );
}
