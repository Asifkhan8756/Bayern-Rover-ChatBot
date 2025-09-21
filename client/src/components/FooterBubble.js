import React from 'react';

function FooterBubble() {
  return (
    <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 z-50">
      <span className="text-xs text-white text-center drop-shadow-md font-medium">
        © 2025 Bayern Rover &nbsp;|&nbsp; Developed by
        <a
          href="https://github.com/EnshrinedSharan"
          className="text-black underline mx-1"
          target="_blank"
          rel="noopener noreferrer"
        >
          Sai Sharan M
        </a>
        |
        <a
          href="https://github.com/AsifKhan"
          className="text-black underline mx-1"
          target="_blank"
          rel="noopener noreferrer"
        >
          Asif Khan
        </a>
        |
        <a
          href="https://github.com/HarshD"
          className="text-black underline mx-1"
          target="_blank"
          rel="noopener noreferrer"
        >
          Harsh D
        </a>
        <br />
        Chatbot powered by{' '}
        <a
          href="https://openai.com/"
          className="text-black underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          OpenAI
        </a>
      </span>
    </div>
  );
}

export default FooterBubble;
