// Import required modules and libraries
const express = require("express")
const http = require("http")
const socketIo = require("socket.io")
const { url } = require("inspector")
const axios = require('axios');
require("dotenv").config()
const path = require("path");

// Configure and initialize OpenAI API client
const OpenAI = require("openai");

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY, // This reads your key from .env
});

// Express & SOCKET.IO Setup
const app = express()
const server = http.createServer(app)

const io = socketIo(server);

// ===== SIMPLIFIED CITY DATA WITH IMAGES =====
const cities = {
  Munich: {
    intro: "Munich is the capital of Bavaria, famous for Oktoberfest, beer gardens, and rich Bavarian culture! 🍺",
    facts: [
      "🍺 Home to the world-famous Oktoberfest (starts in September!)",
      "🌳 English Garden is larger than New York's Central Park",
      "🏰 Has over 40 museums and 100 art galleries",
      "⚽ FC Bayern Munich's home city",
    ],
    attractions: [
      {
        name: "Marienplatz",
        description: "Historic city center with Glockenspiel",
        transport: "🚇 S1-S8 to Marienplatz"
      },
      {
        name: "English Garden",
        description: "Huge park with beer gardens",
        transport: "🚇 U3/U6 to Universität"
      },
      {
        name: "Nymphenburg Palace",
        description: "Beautiful baroque palace",
        transport: "🚋 Tram 17"
      },
    ],
    restaurants: [
      {
        name: "Hofbräuhaus",
        specialty: "Traditional beer hall",
        transport: "🚌 Bus 100 to Platzl"
      },
      {
        name: "Augustiner-Bräu",
        specialty: "Authentic Bavarian cuisine",
        transport: "🚇 U3/U6 to Münchner Freiheit"
      },
      {
        name: "Ratskeller München",
        specialty: "Fine dining in historic cellar",
        transport: "🚶‍♂️ At Marienplatz"
      },
    ],
  },
  Regensburg: {
    intro: "Regensburg is a UNESCO World Heritage medieval city with the famous Stone Bridge over the Danube! 🏰",
    facts: [
      "🏛️ UNESCO World Heritage Site with 1,500+ listed buildings",
      "🌭 Home to world's oldest sausage kitchen (since 1135!)",
      "🏰 Was Bavaria's capital for 150+ years",
      "🎵 Famous cathedral boys' choir for 1,000+ years",
    ],
    attractions: [
      {
        name: "Stone Bridge",
        description: "Medieval bridge engineering marvel",
        transport: "🚶‍♂️ Walking distance from old town"
      },
      {
        name: "Regensburg Cathedral",
        description: "Gothic cathedral with famous choir",
        transport: "🚌 Bus 1, 2 to Domplatz"
      },
      {
        name: "Old Town",
        description: "Medieval streets and buildings",
        transport: "🚶‍♂️ Walking tour area"
      },
    ],
    restaurants: [
      {
        name: "Historische Wurstküche",
        specialty: "World's oldest sausage kitchen",
        transport: "🚶‍♂️ 2min from Stone Bridge"
      },
      {
        name: "Spitalgarten",
        specialty: "Traditional beer garden",
        transport: "🚌 Bus 11 to Kumpfmühler Brücke"
      },
      {
        name: "Storstad",
        specialty: "Modern European cuisine",
        transport: "🚶‍♂️ 5min from cathedral"
      },
    ],
  },
  Passau: {
    intro:
      "Passau, the 'City of Three Rivers', sits where Danube, Inn, and Ilz rivers meet with stunning baroque architecture! 🚢",
    facts: [
      "🎹 St. Stephen's Cathedral has world's largest church organ (17,974 pipes!)",
      "🌊 Three rivers (Danube, Inn, Ilz) meet here",
      "🏰 Called 'Venice of Bavaria' for its architecture",
      "⚔️ Was important medieval salt trading center",
    ],
    attractions: [
      {
        name: "St. Stephen's Cathedral",
        description: "Baroque cathedral with massive organ",
        transport: "🚶‍♂️ City center location"
      },
      {
        name: "Three Rivers Point",
        description: "Where three rivers meet",
        transport: "🚶‍♂️ 10min walk from center"
      },
      {
        name: "Veste Oberhaus",
        description: "Fortress with panoramic views",
        transport: "🚌 Bus 9 to Veste Oberhaus"
      },
    ],
    restaurants: [
      {
        name: "ScharfrichterHaus",
        specialty: "Austrian-Bavarian with river views",
        transport: "🚌 Bus 1, 2 to Rathausplatz"
      },
      {
        name: "Ratskeller Passau",
        specialty: "Traditional in historic cellar",
        transport: "🚶‍♂️ At Rathausplatz"
      },
      {
        name: "Wirtshaus Bayerischer Löwe",
        specialty: "Local Bavarian dishes",
        transport: "🚌 Bus 4 to Innstadt"
      },
    ],
  },
}

// ===== USER SESSIONS MANAGEMENT =====
const userSessions = new Map()

function getSession(socketId) {
  if (!userSessions.has(socketId)) {
    userSessions.set(socketId, {
      currentCity: null,
      itineraries: { Munich: [], Regensburg: [], Passau: [] },
      step: "initial_greeting",
      editingCity: null,
      failureCount: 0,
    })
  }
  return userSessions.get(socketId)
}

// ===== HELPER FUNCTIONS =====
function detectCity(message) {
  const lower = message.toLowerCase()
  if (lower.includes("munich")) return "Munich"
  if (lower.includes("regensburg")) return "Regensburg"
  if (lower.includes("passau")) return "Passau"
  return null
}

function isAffirmative(message) {
  const lower = message.toLowerCase()
  return ["yes", "yeah", "yep", "sure", "ok", "okay", "definitely"].some((word) => lower.includes(word))
}

function isNegative(message) {
  const lower = message.toLowerCase()
  return ["no", "nope", "not really", "nah", "skip"].some((word) => lower.includes(word))
}

function isGreeting(message) {
  const lower = message.toLowerCase()
  return ["hi", "hello", "hey", "good morning", "good afternoon"].some((word) => lower.includes(word))
}

function isWellbeingResponse(message) {
  const lower = message.toLowerCase()
  return ["good", "fine", "great", "okay", "ok", "well", "alright", "not bad"].some((word) => lower.includes(word))
}

function showCityItinerary(session, cityName) {
  const itinerary = session.itineraries[cityName]
  if (itinerary.length === 0) {
    return `📋 **${cityName.toUpperCase()} ITINERARY**\n\nYour ${cityName} itinerary is empty! Plan a trip to ${cityName} to add items.`
  }

  let response = `📋 **${cityName.toUpperCase()} ITINERARY**\n\n`
  itinerary.forEach((item, i) => {
    response += `${i + 1}. ${item}\n`
  })
  response += `\n✨ Total items: ${itinerary.length}`
  response += `\n\n💡 Say "add to ${cityName}" or "remove from ${cityName}" to edit this itinerary!`
  return response
}

function showAllItineraries(session) {
  let response = "📋 **ALL YOUR BAVARIA ITINERARIES**\n\n"
  let hasAnyItems = false

  Object.keys(session.itineraries).forEach((city) => {
    const itinerary = session.itineraries[city]
    response += `🏰 **${city.toUpperCase()}** (${itinerary.length} items)\n`
    if (itinerary.length > 0) {
      hasAnyItems = true
      itinerary.forEach((item, i) => {
        response += `   ${i + 1}. ${item.split(" - ")[0]}\n`
      })
    } else {
      response += `   No items yet\n`
    }
    response += `\n`
  })

  if (hasAnyItems) {
    response += `💡 **Commands:**\n• "show munich itinerary" - View specific city\n• "add to munich" - Add items to a city\n• "remove from passau" - Remove items from a city`
  } else {
    response += `Start planning by choosing a city: Munich, Regensburg, or Passau!`
  }

  return response
}

function parseSelections(message, items) {
  const lower = message.toLowerCase()
  const selected = []

  // Check for numbers
  for (let i = 0; i < items.length; i++) {
    if (lower.includes((i + 1).toString())) {
      selected.push(items[i])
    }
  }

  // Check for names
  items.forEach((item) => {
    const itemName = item.name.toLowerCase()
    if (lower.includes(itemName) || lower.includes(itemName.split(" ")[0])) {
      if (!selected.find((s) => s.name === item.name)) {
        selected.push(item)
      }
    }
  })

  return selected
}

// ===== CUSTOM LOGIC DETECTION =====
function shouldUseCustomLogic(message, session) {
  const lower = message.toLowerCase()

  // Here we always use custom logic if user is in an active conversation flow
  if (session.step !== "initial_greeting" && session.step !== "completed") {
    return true
  }

  // Check for Bavaria-related keywords
  const bavariaKeywords = [
    "munich",
    "regensburg",
    "passau",
    "bavaria",
    "bavarian",
    "itinerary",
    "restaurant",
    "attraction",
    "travel",
    "visit",
    "plan",
    "trip",
    "city",
    "beer",
    "oktoberfest",
    "cathedral",
    "danube",
    "stone bridge",
    "english garden",
    "marienplatz",
  ]

  // Check for command keywords
  const commandKeywords = ["show", "add to", "remove from", "help", "skip", "yes", "no", "yeah", "nope", "sure", "okay"]

  // Check for greeting keywords
  const greetingKeywords = [
    "hi",
    "hello",
    "hey",
    "good morning",
    "good afternoon",
    "how are you",
    "what's up",
    "whats up",
  ]

  // Check for wellbeing keywords
  const wellbeingKeywords = ["good", "fine", "great", "well", "alright", "not bad"]

  const allCustomKeywords = [...bavariaKeywords, ...commandKeywords, ...greetingKeywords, ...wellbeingKeywords]

  return allCustomKeywords.some((keyword) => lower.includes(keyword))
}

// ===== CUSTOM LOGIC HANDLER =====
function handleCustomLogic(msg, session, socket) {
  const lower = msg.toLowerCase()
  let response = ""

  // Handle itinerary commands
  if (lower.includes("show") && lower.includes("itinerary")) {
    const city = detectCity(msg)
    if (city) {
      response = showCityItinerary(session, city)
    } else {
      response = showAllItineraries(session)
    }
    return response
  }

  // Handle edit commands
  if (lower.includes("add to") || lower.includes("remove from")) {
    const city = detectCity(msg)
    if (city) {
      if (lower.includes("add to")) {
        session.editingCity = city
        session.currentCity = city
        session.step = "start_itinerary"
        response = `Great! Let's add items to your ${city} itinerary! 📋`
      } else if (lower.includes("remove from")) {
        const itinerary = session.itineraries[city]
        if (itinerary.length === 0) {
          response = `Your ${city} itinerary is already empty!`
        } else {
          response =
            showCityItinerary(session, city) + `\n\nWhich item would you like to remove? (Say the number or name)`
          session.editingCity = city
          session.step = "remove_item"
        }
      }
      return response
    }
  }

  // Handle item removal
  if (session.step === "remove_item" && session.editingCity) {
    const itinerary = session.itineraries[session.editingCity]
    let removed = false

    const num = Number.parseInt(msg)
    if (num && num >= 1 && num <= itinerary.length) {
      const removedItem = itinerary.splice(num - 1, 1)[0]
      response = `✅ Removed: ${removedItem.split(" - ")[0]}\n\n${showCityItinerary(session, session.editingCity)}`
      removed = true
    } else {
      for (let i = 0; i < itinerary.length; i++) {
        if (itinerary[i].toLowerCase().includes(lower)) {
          const removedItem = itinerary.splice(i, 1)[0]
          response = `✅ Removed: ${removedItem.split(" - ")[0]}\n\n${showCityItinerary(session, session.editingCity)}`
          removed = true
          break
        }
      }
    }

    if (!removed) {
      response = `I couldn't find "${msg}" in your ${session.editingCity} itinerary. Try the number or exact name.`
    }

    session.step = "completed"
    session.editingCity = null
    return response
  }

  // Help command
  if (lower.includes("help")) {
    response = `I can help you plan visits to Bavaria cities! 🏰\n\n**Planning Commands:**\n• Choose a city: Munich, Regensburg, or Passau\n• Build itineraries with restaurants and attractions\n\n**Viewing Commands:**\n• "show all itineraries" - See all your plans\n• "show munich itinerary" - View specific city\n\n**Editing Commands:**\n• "add to regensburg" - Add more items\n• "remove from passau" - Remove items\n\nFor other questions, I can also help with general topics using AI! 🤖\n\nWhat would you like to do?`
    return response
  }

  // Main conversation flow
  switch (session.step) {
    case "initial_greeting":
      if (isGreeting(msg)) {
        response = "Hey! How are you doing? 😊"
        session.step = "wellbeing_check"
      } else {
        response = "Hi there! 👋 How are you doing?"
        session.step = "wellbeing_check"
      }
      break

    case "wellbeing_check":
      if (isWellbeingResponse(msg)) {
        response = "That's great! What's up? 😄"
        session.step = "whats_up"
      } else {
        response = "How are you doing today? 😊"
      }
      break

    case "whats_up":
      response =
        "I'm your Bavaria travel guide! 🏰 I can help you plan trips to Munich, Regensburg, or Passau. I can also answer other questions using AI! Which city would you like to explore, or what else can I help you with?"
      session.step = "city_selection"
      break

    case "city_selection":
      const city = detectCity(msg)
      if (city) {
        session.currentCity = city
        session.step = "city_intro"
        response = `Awesome choice! ${cities[city].intro}\n\nWould you like to hear some fun facts about ${city}?`
      } else {
        session.failureCount++
        if (session.failureCount >= 2) {
          // After 2 failures, fall back to OpenAI
          return null
        } else {
          response =
            "Please choose one of these cities: Munich, Regensburg, or Passau. Which one sounds interesting? Or ask me anything else!"
        }
      }
      break

    case "city_intro":
      if (isAffirmative(msg)) {
        const facts = cities[session.currentCity].facts
        response = `Here are some cool facts about ${session.currentCity}:\n\n${facts.join("\n\n")}\n\nOk, let's build your ${session.currentCity} itinerary! 📋, First, let me show you some Tourist Spots.`
        session.step = "start_itinerary"
      } else if (isNegative(msg)) {
        response = `No problem! Ok, let's build your ${session.currentCity} itinerary! 📋, First, let me show you some Tourist Spots.`
        session.step = "start_itinerary"
      } else {
        response = `Would you like to hear fun facts about ${session.currentCity}? (Yes/No)`
      }
      break

    case "start_itinerary":
      response = `🏛️ **TOP TOURIST SPOTS IN ${session.currentCity.toUpperCase()}:**\n\n`
      const attractions = cities[session.currentCity].attractions
      attractions.forEach((attr, i) => {
        response += `${i + 1}. **${attr.name}**\n   ${attr.description}\n   🚌 ${attr.transport}\n  \n`
      })
      response += `Which tourist spots would you like to add to your ${session.currentCity} itinerary?\n(Say numbers like "1 and 2", names like "Marienplatz", or "skip")`
      session.step = "select_attractions"
      break

    case "select_attractions":
      if (lower.includes("skip") || isNegative(msg)) {
        response = `No tourist spots added to ${session.currentCity}. Now let's look at restaurants! 🍽️`
        session.step = "show_restaurants"
      } else {
        const attractions = cities[session.currentCity].attractions
        const selectedAttractions = parseSelections(msg, attractions)

        if (selectedAttractions.length > 0) {
          selectedAttractions.forEach((attr) => {
            session.itineraries[session.currentCity].push(`🏛️ ${attr.name} - ${attr.description} (${attr.transport})`)
          })

          const names = selectedAttractions.map((a) => a.name).join(", ")
          response = `✅ Added tourist spots to ${session.currentCity}: ${names}\n\nGreat! Now let's look at restaurants! 🍽️`
          session.step = "show_restaurants"
        } else {
          response = `I didn't catch which tourist spots you want. Please say:\n• Numbers: "1", "2", "1 and 3"\n• Names: "Marienplatz", "English Garden"\n• Or "skip" to skip attractions`
        }
      }
      break

    case "show_restaurants":
      response = `🍽️ **TOP RESTAURANTS IN ${session.currentCity.toUpperCase()}:**\n\n`
      const restaurants = cities[session.currentCity].restaurants
      restaurants.forEach((rest, i) => {
        response += `${i + 1}. **${rest.name}**\n   ${rest.specialty}\n   🚌 ${rest.transport}\n  \n`
      })
      response += `Which restaurants would you like to add to your ${session.currentCity} itinerary?\n(Say numbers like "1 and 3", names like "Hofbräuhaus", or "skip")`
      session.step = "select_restaurants"
      break

    case "select_restaurants":
      if (lower.includes("skip") || isNegative(msg)) {
        response =
          showCityItinerary(session, session.currentCity) +
          `\n\n🎉 Your ${session.currentCity} itinerary is ready!\n\nWould you like to plan another city or need help with anything else?`
        session.step = "completed"
      } else {
        const restaurants = cities[session.currentCity].restaurants
        const selectedRestaurants = parseSelections(msg, restaurants)

        if (selectedRestaurants.length > 0) {
          selectedRestaurants.forEach((rest) => {
            session.itineraries[session.currentCity].push(`🍽️ ${rest.name} - ${rest.specialty} (${rest.transport})`)
          })

          const names = selectedRestaurants.map((r) => r.name).join(", ")
          response =
            `✅ Added restaurants to ${session.currentCity}: ${names}\n\n` +
            showCityItinerary(session, session.currentCity) +
            `\n\n🎉 Your ${session.currentCity} itinerary is complete!\n\nWould you like to plan another city or need help with anything else?`
          session.step = "completed"
        } else {
          response = `I didn't catch which restaurants you want. Please say:\n• Numbers: "1", "2", "1 and 3"\n• Names: "Hofbräuhaus", "Augustiner"\n• Or "skip" to skip restaurants`
        }
      }
      break

    case "completed":
      if (lower.includes("another city") || lower.includes("new city") || detectCity(msg)) {
        const newCity = detectCity(msg)
        if (newCity) {
          session.currentCity = newCity
          session.step = "city_intro"
          response = `Excellent! Let's explore ${newCity}! ${cities[newCity].intro}\n\nWould you like to hear some fun facts about ${newCity}?`
        } else {
          response = "Which city would you like to explore next: Munich, Regensburg, or Passau?"
        }
      } else if (lower.includes("help")) {
        response = `I can help you with:\n\n🏰 Plan another Bavaria city\n📋 "show all itineraries" - View all your plans\n✏️ "add to [city]" - Add more items\n🗑️ "remove from [city]" - Remove items\n🤖 Ask me anything else using AI!\n\nWhat would you like to do?`
      } else if (lower.includes("done") || lower.includes("finished") || lower.includes("thank")) {
        response =
          showAllItineraries(session) + `\n\n🎉 Perfect! Have amazing trips in Bavaria!\n\nEnjoy your adventures! 🍺🏰`
      } else {
        // For completed state, if it's not a recognized command, fall back to OpenAI
        return null
      }
      break

    default:
      response = "Hi there! 👋"
      session.step = "initial_greeting"
  }

  return response
}

// ===== OPENAI FALLBACK =====
async function handleOpenAIFallback(msg, socket) {
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content:
            "You are a helpful assistant. If asked about Bavaria, Munich, Regensburg, or Passau, mention that you can also help with detailed travel planning for these cities if they're interested.",
        },
        { role: "user", content: msg },
      ],
    })

    const aiReply = completion.choices[0].message.content
    return aiReply
  } catch (err) {
    console.error("❌ OpenAI error:", err.message)
    return "⚠️ Sorry, I couldn't get a response right now. Please try again."
  }
}

// ===== SOCKET.IO HANDLER =====
io.on("connection", (socket) => {
  // === Serve static city images if user mentions a city ===
  const knownCities = {
 /* "passau": "/images/cities/passau.jpg",
  "munich": "/images/cities/munich.jpg",
  "regensburg": "/images/cities/regensburg.jpg" */
};

  socket.on("user_message", (msg) => {
    const userMsg = msg.toLowerCase();
    let imagePath = null;
    let matchedCity = null;

    for (let city in knownCities) {
      if (userMsg.includes(city)) {
        imagePath = knownCities[city];
        matchedCity = city;
        break;
      }
    }

    if (imagePath) {
      socket.emit(
        "bot_response",
        `Here is an image of ${matchedCity.charAt(0).toUpperCase() + matchedCity.slice(1)}: <img src="${imagePath}" style="max-width:300px;">`
      );
    }
  });
  console.log("User connected:", socket.id)
  socket.emit("bot_response", "Hi there! 👋 I'm your Bavaria travel guide and AI assistant!")

  socket.on("user_message", async (msg) => {
    console.log(`User ${socket.id}:`, msg);

    // Always use OpenAI API for every message
    const response = await handleOpenAIFallback(msg, socket);

    socket.emit("bot_response", response);
    console.log(`Bot to ${socket.id}:`, response.substring(0, 100) + "...");
  })

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id)
    userSessions.delete(socket.id)
  })
})

// ===== GOOGLE PLACES API: CITY PHOTO ENDPOINT =====
app.get('/api/city-photo', async (req, res) => {
  const city = req.query.city;
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;

  try {
    // 1. Search for the place_id of the city
    const searchResp = await axios.get('https://maps.googleapis.com/maps/api/place/findplacefromtext/json', {
      params: {
        input: city,
        inputtype: 'textquery',
        fields: 'photos,place_id',
        key: apiKey,
      }
    });

    const candidates = searchResp.data.candidates;
    if (!candidates || candidates.length === 0 || !candidates[0].photos) {
      return res.status(404).json({ error: 'No photo found for this city.' });
    }

    // 2. Get the photo_reference
    const photoRef = candidates[0].photos[0].photo_reference;

    // 3. Construct photo URL (don't fetch it server-side, just send URL to frontend)
    const photoUrl = `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference=${photoRef}&key=${apiKey}`;

    res.json({ photoUrl });
  } catch (err) {
    res.status(500).json({ error: 'Error fetching city photo.' });
  }
});

// Serve static files from the 'public' folder first, then 'build' for React
app.use(express.static(path.join(__dirname, "public")));
app.use(express.static(path.join(__dirname, "build")));

// Serve index.html when the root URL (/) is requested
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "build", "index.html"));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Bayern Rover Chatbot & AI Assistant is running on port ${PORT}`);
});