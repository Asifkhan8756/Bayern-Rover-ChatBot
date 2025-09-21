// LandingPage.js
import React from "react";
import "../styles/main.css";
import bannerImage from "../assets/banner.jpg";
import bavariaLogo from "../assets/bavaria-map.png";
import { Link } from "react-router-dom";
import FooterBubble from "./FooterBubble";

export default function LandingPage() {
  return (
    <>
      <header className="navbar">
        <div className="brand-static">
          <img src={bavariaLogo} alt="Bavaria Logo" className="logo" />
          <h1 className="brand-name">Bayern Rover</h1>
        </div>
      </header>
      <section
        className="hero"
        style={{ backgroundImage: `url(${bannerImage})` }}
      >
        <div className="overlay">
          <h2 className="hero-title">
            Explore Bavaria <span className="highlight">Like a Local</span>
          </h2>
          <p className="hero-subtitle">
            Your AI chatbot to Bavaria’s most beautiful cities. Get instant
            recommendations for attractions, restaurants, and transportation.
          </p>
          <Link to="/chat">
            <button className="explore-button">Start Exploring ➜</button>
          </Link>
        </div>
      </section>

      <section className="info-cards">
        <div className="card">
          <div className="icon blue">🚆</div>
          <h3>Transportation</h3>
          <p>
            Get information about public transport options, schedules, and the
            best ways to travel between Bavarian cities.
          </p>
        </div>
        <div className="card">
          <div className="icon blue">🍽️</div>
          <h3>Local Cuisine</h3>
          <p>
            Discover authentic Bavarian restaurants, beer gardens, and food
            markets that locals love.
          </p>
        </div>
        <div className="card">
          <div className="icon blue">🏰</div>
          <h3>Scenic Attractions</h3>
          <p>
            Explore breathtaking landscapes, castles, lakes, and natural wonders
            throughout Bavaria’s picturesque countryside.
          </p>
        </div>
      </section>

<FooterBubble />
    </>
  );
}
