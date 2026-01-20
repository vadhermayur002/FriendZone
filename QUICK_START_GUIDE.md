# 🏆 Multi-Game Tournament System - Quick Start Guide

## ✨ What's New

Your WhatsApp clone now has:
1. **Game Selection** - Choose which game to play before inviting
2. **3 Games** - Tic Tac Toe, Rock Paper Scissors, Dice Game
3. **Tournament Mode** - Play all 3 games in sequence, tournament winner gets highest points!
4. **Live Scoreboard** - Watch scores update in real-time
5. **Game Stats** - Individual stats tracked per game and per tournament

---

## 🎮 HOW TO PLAY

### Single Game (Existing Feature, Enhanced)

**Initiator**:
1. Open chat with a contact
2. Click the **game button** (🎮 icon) in chat header
3. **GameSelector** modal appears
4. Choose a game from the grid:
   - 🎮 Tic Tac Toe
   - ✋ Rock Paper Scissors  
   - 🎲 Dice Game
5. Click "Play [Game Name]"
6. Game invite sent!

**Responder**:
1. Notification shows: **"[Name] wants to play"**
2. **GameRequestModalV2** appears with 2 tabs
3. **"Single Game"** tab is selected
4. See available games as radio options
5. Select a game (or leave default)
6. Click "Play"
7. Game starts!

---

### Tournament Mode (NEW!)

**Initiator**:
1. Open chat with a contact
2. Click the **game button** (🎮 icon)
3. **GameSelector** modal appears
4. Click **"🏆 Tournament"** tab
5. See tournament rules:
   - Round 1: Tic Tac Toe 🎮
   - Round 2: Rock Paper Scissors ✋
   - Round 3: Dice Game 🎲
6. Click "Start Tournament"
7. Tournament request sent!

**Responder**:
1. Notification shows: **"[Name] wants to play"**
2. **GameRequestModalV2** appears
3. Click **"🏆 Tournament"** tab
4. See all 3 games in tournament
5. See scoring rules
6. Click "Start Tournament"
7. Tournament starts with Round 1!

**During Tournament**:
1. Left side: Current game UI (game changes each round)
2. Right side: **TournamentScoreboard** showing:
   - Current round number
   - Both players' scores
   - All completed rounds with results
   - Upcoming rounds
3. After each game finishes:
   - Points automatically awarded
   - Scoreboard updates
   - See "Continue to Next Round" button
4. After Round 3:
   - Final scores shown
   - **Tournament Winner** announced! 🏆
   - Both players' stats updated

---

## 📊 Scoring

### Tic Tac Toe
- **Win** = 1 point
- **Draw** = 0.5 points
- **Loss** = 0 points

### Rock Paper Scissors (Best of 3)
- **Win series** = 1 point
- **Draw** = 0.5 points
- **Loss** = 0 points

### Dice Game
- First to 20 wins = 1 point
- Draw = 0.5 points
- Loss = 0 points

### Tournament Winner
- **Highest total points** after 3 games wins tournament
- If tied on points, it's a **Tournament Draw**

---

## 🎯 GAME RULES

### 1. Tic Tac Toe 🎮
- **Players**: 2
- **Board**: 3x3 grid
- **Goal**: Get 3 in a row (horizontal, vertical, or diagonal)
- **Symbols**: X (Player 1) and O (Player 2)
- **Draw**: If board fills with no winner

### 2. Rock Paper Scissors ✋
- **Rounds**: Best of 3 (first to 2 wins)
- **Moves**: Rock (🪨), Paper (📄), Scissors (✂️)
- **Rules**:
  - Rock beats Scissors
  - Scissors beats Paper
  - Paper beats Rock
  - Same moves = Draw round
- **Win**: First to 2 round wins

### 3. Dice Game 🎲
- **Players**: 2, take turns
- **Goal**: First to 20+ points wins
- **Action**: Roll dice (1-6)
- **Scoring**: Add roll result to score
- **Turn**: Passes to opponent after each roll

---

## 📁 FILE STRUCTURE

```
NEW FILES CREATED:
├── server/src/sockets/games/
│   └── tournamentManager.js          # Tournament logic
├── server/src/sockets/
│   └── tournament.socket.js           # Socket events
└── client/src/components/
    ├── GameSelector.jsx               # Mode selection
    ├── GameRequestModalV2.jsx          # Enhanced invitation
    ├── TournamentScoreboard.jsx        # Scoreboard display
    ├── GameRenderer.jsx                # Game router
    └── games/
        ├── RockPaperScissors.jsx       # RPS game
        └── DiceGame.jsx                # Dice game

MODIFIED FILES (MINIMAL):
├── server/src/server.js               # +3 lines
└── client/src/pages/Chat.jsx           # Updated state/handlers

UNTOUCHED (100% Compatible):
├── Tic Tac Toe game logic
├── Game manager system
├── Chat system
├── Auth system
└── All existing socket events
```

---

## 🔌 SOCKET EVENTS

### NEW TOURNAMENT EVENTS

```javascript
// Client sends
socket.emit("tournament:request", { to, context })
socket.emit("tournament:accept", { from, context })
socket.emit("tournament:gameMove", { tournamentId, gameId, move })
socket.emit("tournament:nextRound", { tournamentId })
socket.emit("tournament:exit", { tournamentId, reason })

// Client receives
socket.on("tournament:started", (tournament) => {})
socket.on("tournament:gameUpdate", (data) => {})
socket.on("tournament:roundStarted", (tournament) => {})
socket.on("tournament:finished", (tournament) => {})
socket.on("tournament:ended", () => {})
```

### EXISTING GAME EVENTS (Still Work)
```javascript
socket.emit("game:request", { to, context, gameType })
socket.emit("game:accept", { from, context, gameType })
socket.emit("game:move", { gameId, index/move/action })
socket.emit("game:playAgain", { gameId })
socket.emit("game:exit", { gameId })
```

---

## 🔄 STATE FLOW

### Single Game
```
game:request
    ↓
game:incoming
    ↓
game:accept
    ↓
game:start
    ↓
game:move (loop)
    ↓
game:update (loop)
    ↓
game:end (or game:playAgain)
```

### Tournament
```
tournament:request
    ↓
game:incoming (with mode: "tournament")
    ↓
tournament:accept
    ↓
tournament:started (Round 1 game initialized)
    ↓
tournament:gameMove (loop)
    ↓
tournament:gameUpdate (loop)
    ↓
tournament:nextRound
    ↓
tournament:roundStarted (Round 2) OR tournament:finished
    ↓
[repeat for each round]
    ↓
tournament:finished (with winner)
```

---

## 🧪 TESTING

### To Test Locally
1. **Start server**: `node server/src/server.js`
2. **Start client**: `npm run dev` in client folder
3. **Open two browser windows** (or incognito)
4. **Login as two different users**
5. **User A**: Open chat with User B
6. **User A**: Click game button
7. **User A**: Select single game or tournament
8. **User B**: See invitation modal
9. **User B**: Accept game/tournament
10. **Both**: Play and see results

### To Test Tournament
- Repeat above with "Tournament" mode
- After each game, click "Continue to Next Round"
- Watch scoreboard update
- See final winner after Round 3

---

## ⚙️ CONFIGURATION

### To Change Game Sequence
Edit `server/src/sockets/tournament.socket.js`, line with:
```javascript
const gameSequence = ["tictactoe", "rockpaperscissors", "dicegame"];
```

Change order or add new game types (must exist in GameManager).

### To Change Scoring Rules
Edit `server/src/sockets/games/tournamentManager.js`:
```javascript
// Change point values
tournament.scores[player1] += 1;    // Win points
tournament.scores[player2] += 0.5;  // Draw points
```

### To Change Target Score (Dice Game)
Edit `server/src/sockets/games/diceGame.js`:
```javascript
targetScore: 20  // Change to any number
```

---

## 🐛 TROUBLESHOOTING

### "Game button not appearing"
- ✅ Ensure client is importing GameSelector
- ✅ Check browser console for errors
- ✅ Refresh page

### "Game invitation not received"
- ✅ Check socket connection (console should show "Connected")
- ✅ Both users should be in same room/chat
- ✅ Verify `game:incoming` event is being emitted

### "Tournament moves not working"
- ✅ Check game type matches current round
- ✅ Verify `tournament:gameMove` is being sent with correct payload
- ✅ Check server logs for errors

### "Scoreboard not updating"
- ✅ Ensure `tournament:gameUpdate` event is received
- ✅ Check that tournament state has `roundResults`
- ✅ Verify socket connection is active

### "Game won't finish"
- ✅ For Tic Tac Toe: Board should show winner or "DRAW"
- ✅ For RPS: First to 2 wins round
- ✅ For Dice: First to 20+ wins

---

## 📈 STATS TRACKING

### Per-Game Stats
- Games played
- Wins
- Losses
- Draws
- Win rate (%)

### Tournament Stats
- Tournament wins
- Tournament stats per game type
- Head-to-head records

### View Stats
- `GET /games/stats` - Your stats
- `GET /games/leaderboard?gameType=...` - Global leaderboard

---

## 🎨 CUSTOMIZATION

### Change Game Icons
Edit component's `gameIcons` object:
```javascript
const gameIcons = {
  tictactoe: "🎮",           // Change to ⭕ or 🎯
  rockpaperscissors: "✋",    // Change to 🤜 or 👊
  dicegame: "🎲"             // Change to 🎰 or 🔲
};
```

### Change Colors
Edit CSS files (gameSelector.css, tournamentScoreboard.css, etc.):
```css
/* Change accent color from #007AFF (blue) to your color */
background: linear-gradient(135deg, #007AFF 0%, #0051d5 100%);
```

### Change Scoreboard Position
In Chat.jsx, change layout flex direction:
```javascript
<div style={{ display: "flex", flexDirection: "column" }}> 
  {/* Scoreboard above game instead of side-by-side */}
</div>
```

---

## ✅ CHECKLIST FOR DEPLOYMENT

- [ ] Test single game with multiple players
- [ ] Test tournament mode end-to-end
- [ ] Test game stats recording
- [ ] Test reconnection during tournament
- [ ] Test exit/cleanup on game/tournament end
- [ ] Verify no console errors
- [ ] Test on mobile/tablet
- [ ] Check responsive UI
- [ ] Verify animations are smooth
- [ ] Test with slow network (use DevTools throttling)

---

## 📞 SUPPORT

If you encounter any issues:

1. **Check server logs** for socket errors
2. **Check browser console** (F12 → Console tab)
3. **Verify socket connection** is established
4. **Restart both server and client** if stuck
5. **Clear browser cache** if UI looks wrong

---

## 🚀 You're all set!

Enjoy your new tournament system! Players can now:
- ✅ Play individual games with choice of game type
- ✅ Challenge friends to tournaments
- ✅ Track stats and compete on leaderboards
- ✅ See live tournament results

Have fun! 🎮⚔️🏆
