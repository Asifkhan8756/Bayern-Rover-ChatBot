// ChatBox.js
import React, { useState, useEffect, useRef } from "react";
import "../styles/chatpage.css";
import bavariaLogo from "../assets/bavaria-map.png";
import { Link } from "react-router-dom";
import { io } from "socket.io-client";
import messageCompleteSound from "../assets/messagecomplete.mp3";
import axios from "axios";

// Add city and restaurant lists
const cityNames = ["Munich", "Regensburg", "Passau"];
const restaurantNames = [
  "Hofbräuhaus",
  "Augustiner-Bräu",
  "Ratskeller München",
  "Historische Wurstküche",
  "Spitalgarten",
  "Storstad",
  "ScharfrichterHaus",
  "Ratskeller Passau",
  "Wirtshaus Bayerischer Löwe",
];

// Global socket instance
const socket = io("http://localhost:3000", {
  autoConnect: false,
});

export default function ChatBox() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isBotTyping, setIsBotTyping] = useState(false);
  const [canPlaySound, setCanPlaySound] = useState(false);
  const [cityPhoto, setCityPhoto] = useState(null);

  const messagesEndRef = useRef(null);
  const audioRef = useRef(new Audio(messageCompleteSound));

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isBotTyping]);

  // Unlock sound on first user click
  useEffect(() => {
    const enableSound = () => {
      setCanPlaySound(true);
      window.removeEventListener("click", enableSound);
    };
    window.addEventListener("click", enableSound);

    return () => window.removeEventListener("click", enableSound);
  }, []);

  // Load audio
  useEffect(() => {
    audioRef.current.load();
  }, []);

  // Socket setup
  useEffect(() => {
    if (!socket.connected) {
      socket.connect();
    }

    const handleBotResponse = (response) => {
      setIsBotTyping(true);
      const delay = Math.min(2500, 500 + response.length * 50);

      setTimeout(() => {
        setIsBotTyping(false);
        setMessages((prev) => [...prev, { from: "bot", text: response }]);
        if (canPlaySound) {
          audioRef.current.play().catch((err) => {
            console.warn("Audio play blocked:", err);
          });
        }
      }, delay);
    };

    socket.on("bot_response", handleBotResponse);

    return () => {
      socket.off("bot_response", handleBotResponse);
    };
  }, [canPlaySound]);

  // Fetch city photo from backend API
  const fetchCityPhoto = async (placeName) => {
    try {
      const response = await axios.get(`/api/city-photo?city=${encodeURIComponent(placeName)}`);
      setCityPhoto(response.data.photoUrl);
      console.log("City Photo URL:", response.data.photoUrl);
    } catch (err) {
      setCityPhoto(null);
      // Optionally handle errors here
    }
  };

  // Improved handleSend function
  const handleSend = async () => {
    if (!input.trim()) return;
    setMessages((prev) => [...prev, { from: "user", text: input }]);

    const lower = input.toLowerCase();
    const allNames = [...cityNames, ...restaurantNames].map(n => n.toLowerCase());
    const match = allNames.find(name => lower.includes(name));
    console.log("Input:", input);
    console.log("Matched name:", match || "No match");

    if (match) {
      // Find original name with correct casing for API (for German names etc)
      const original =
        cityNames.find(n => n.toLowerCase() === match) ||
        restaurantNames.find(n => n.toLowerCase() === match) ||
        match;
      await fetchCityPhoto(original);
    }
    // Do not setCityPhoto(null) here, so the last image stays visible

    socket.emit("user_message", input);
    setInput("");
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") handleSend();
  };

  return (
    <div className="chatbox-container">
      <header className="navbar">
        <Link to="/" style={{ textDecoration: "none" }}>
          <div className="brand-link">
            <img src={bavariaLogo} alt="Bavaria Logo" className="logo" />
            <h1 className="brand-name">Bayern Rover</h1>
          </div>
        </Link>
      </header>

      <div className="chat-messages polished">
        {messages.map((msg, i) => (
          <div key={i} className={`chat-bubble ${msg.from}`}>
            {msg.from === "bot" && <span className="avatar">🤖</span>}
            {msg.from === "user" && <span className="avatar user"></span>}
            <span className="text">{msg.text}</span>
          </div>
        ))}

        {isBotTyping && (
          <div className="chat-bubble bot">
            <span className="avatar">🤖</span>
            <span className="text">
              <span className="dot-elastic">
                <span></span><span></span><span></span>
              </span>
            </span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Type your message..."
        />
        <button onClick={handleSend}>📤</button>
      </div>
      {cityPhoto && (
        <div style={{ margin: 10 }}>
          <img src={cityPhoto} alt="Place" style={{ maxWidth: 400, borderRadius: 8 }} />
        </div>
      )}
    </div>
  );
}
