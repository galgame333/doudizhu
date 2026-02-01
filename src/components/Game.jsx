import React, { useState, useEffect, useRef } from 'react';
import Card from './Card'; // Use simple card first for logic
import Hand from './Hand';
import Controls from './Controls';
import { createDeck, shuffle, sortHand, analyzeHand, canBeat, HAND_TYPES } from '../logic/gameRules';
import { soundManager } from '../utils/SoundManager';
import './Game.css';

const Game = () => {
    // Game State
    const [deck, setDeck] = useState([]);
    const [players, setPlayers] = useState([
        { id: 0, name: 'You', cards: [], role: 'peasant' },
        { id: 1, name: 'Bot Right', cards: [], role: 'peasant' },
        { id: 2, name: 'Bot Left', cards: [], role: 'peasant' }
    ]);
    const [landlordCards, setLandlordCards] = useState([]);
    const [phase, setPhase] = useState('menu'); // menu, shuffling, dealing, bidding, playing, gameover
    const [turnIndex, setTurnIndex] = useState(0); // 0, 1, 2
    const [currentBid, setCurrentBid] = useState(0);
    const [landlordId, setLandlordId] = useState(null);
    const [lastHand, setLastHand] = useState(null); // { type, value, cards, ownerId }
    const [message, setMessage] = useState('');
    const [gameResult, setGameResult] = useState(null);
    const [settingsOpen, setSettingsOpen] = useState(false);

    // User Interaction State
    const [selectedCards, setSelectedCards] = useState([]);

    // Initialize Audio
    useEffect(() => {
        soundManager.init();
    }, []);

    // --- Actions ---

    const startGame = () => {
        setPhase('shuffling');
        setMessage('Drawing cards...');
        soundManager.playSound('deal'); // Just a start sound

        setTimeout(() => {
            const newDeck = shuffle(createDeck());
            // Deal 17 to each, 3 remain
            const p0 = newDeck.slice(0, 17);
            const p1 = newDeck.slice(17, 34);
            const p2 = newDeck.slice(34, 51);
            const remains = newDeck.slice(51);

            setPlayers([
                { id: 0, name: 'You', cards: sortHand(p0), role: 'peasant' },
                { id: 1, name: 'Bot Right', cards: sortHand(p1), role: 'peasant' },
                { id: 2, name: 'Bot Left', cards: sortHand(p2), role: 'peasant' }
            ]);
            setLandlordCards(remains);
            setPhase('bidding');
            setTurnIndex(Math.floor(Math.random() * 3)); // Random start
            setLastHand(null);
            setLandlordId(null);
            setCurrentBid(0);
            setMessage('Bidding Phase');
        }, 1000);
    };

    // --- Bidding Logic ---
    const handleBid = (score) => {
        // Simplified bidding: If score > 0, become landlord immediately for this demo version
        // A real version would loop until 3 passes or 3 bid.
        // We'll simplistic "Call Landlord" logic.

        if (score > 0) {
            soundManager.playSound('call');
            setMessage(`Player ${turnIndex} calls Landlord!`);
            setLandlordId(turnIndex);

            // Give 3 cards
            const newPlayers = [...players];
            newPlayers[turnIndex].cards = sortHand([...newPlayers[turnIndex].cards, ...landlordCards]);
            newPlayers[turnIndex].role = 'landlord';
            setPlayers(newPlayers);

            setPhase('playing');
            // Landlord starts playing
            // Turn index stays same (landlord's turn)
        } else {
            soundManager.playSound('play'); // generic pass sound
            setMessage(`Player ${turnIndex} passes.`);
            // Next player
            const nextTurn = (turnIndex + 1) % 3;
            // If all passed (simplified: assume random start player is forced or loop 3 times)
            // For this demo, if it circles back to start without bid, re-deal? 
            // Let's just force the 3rd guy if 2 passed for simplicity/robustness of demo.
            setTurnIndex(nextTurn);
        }
    };

    // --- Playing Logic ---

    // Validate and Play for User
    const onPlayArgs = () => {
        // user clicked Play
        const hand = analyzeHand(selectedCards);
        if (!hand) {
            setMessage("Invalid Hand!");
            soundManager.playSound('ILLEGAL');
            return;
        }

        // Check if beats last hand
        if (lastHand && lastHand.ownerId !== 0) {
            if (!canBeat(lastHand, selectedCards)) {
                setMessage("Cannot beat that!");
                soundManager.playSound('ILLEGAL');
                return;
            }
        }

        executePlay(0, selectedCards, hand);
        setSelectedCards([]);
    };

    const onPass = () => {
        if (!lastHand || lastHand.ownerId === 0) {
            setMessage("You must play!");
            return;
        }
        soundManager.playSound('play'); // pass sound
        advanceTurn();
    };

    const executePlay = (pid, cardsPlayed, handAnalysis) => {
        // Play sound
        if (handAnalysis.type === HAND_TYPES.BOMB) soundManager.playSound('BOMB');
        else if (handAnalysis.type === HAND_TYPES.ROCKET) soundManager.playSound('ROCKET');
        else if (handAnalysis.type === HAND_TYPES.SINGLE) soundManager.playSound('SINGLE');
        else if (handAnalysis.type === HAND_TYPES.PAIR) soundManager.playSound('PAIR');
        else soundManager.playSound('TRIPLE'); // Generic for complex

        // Remove cards
        const newPlayers = [...players];
        const p = newPlayers[pid];

        // Naive removal by value/suit match? Or just by object reference if we used indices from Hand?
        // Since we reconstructed objects in Logic, we rely on value/suit matching.
        // Better: filter out the specific instances.

        // We will filter by Suit+Rank unique identifiers
        // Ideally cards have unique IDs. Let's use filter with limit. 
        // Or simpler: Hand passed the actual card objects selected.

        p.cards = p.cards.filter(c => !cardsPlayed.includes(c));
        setPlayers(newPlayers);

        // Update Table
        setLastHand({ ...handAnalysis, cards: cardsPlayed, ownerId: pid });

        // Check Win
        if (p.cards.length === 0) {
            handleWin(pid);
        } else {
            advanceTurn();
        }
    };

    const handleWin = (pid) => {
        setPhase('gameover');
        const isLandlord = players[pid].role === 'landlord';
        const userIsLandlord = players[0].role === 'landlord';

        // Correct logic: If winner is landlord, Landlord wins. If winner is peasant, Peasants win.
        const winnerRole = players[pid].role;

        let userWon = false;
        if (winnerRole === 'landlord') {
            userWon = userIsLandlord;
        } else {
            userWon = !userIsLandlord;
        }

        if (userWon) soundManager.playSound('win');
        else soundManager.playSound('lose');

        setGameResult(userWon ? 'Victory!' : 'Defeat!');
    };

    const advanceTurn = () => {
        setTurnIndex(prev => (prev + 1) % 3);
    };

    // --- AI Loop ---
    useEffect(() => {
        if (phase !== 'bidding' && phase !== 'playing') return;

        const currentPlayer = players[turnIndex];
        if (currentPlayer.id === 0) {
            setMessage("Your Turn");
            return; // User turn
        }

        // AI Logic Delay
        const timer = setTimeout(() => {
            if (phase === 'bidding') {
                // Random bid mostly for demo
                // If last guy, force bid if no one bid?
                const wants = Math.random() > 0.5;
                handleBid(wants ? 1 : 0);
            } else if (phase === 'playing') {
                aiPlayTurn(currentPlayer);
            }
        }, 1500);

        return () => clearTimeout(timer);
    }, [turnIndex, phase, players, lastHand]);

    const aiPlayTurn = (player) => {
        // 1. Can we pass?
        const isFreeTurr = (!lastHand || lastHand.ownerId === player.id);

        if (isFreeTurr) {
            // Must play. Play smallest single.
            const smallest = player.cards[player.cards.length - 1]; // Sorted Descending
            const hand = analyzeHand([smallest]);
            executePlay(player.id, [smallest], hand);
            return;
        }

        // 2. Try to beat
        // Simple AI: Find any single/pair/bomb that beats. 
        // Complex AI is out of scope for step 1, we do basic scan.
        const bestMove = findMove(player.cards, lastHand);

        if (bestMove) {
            const hand = analyzeHand(bestMove);
            executePlay(player.id, bestMove, hand);
        } else {
            soundManager.playSound('play'); // Pass
            advanceTurn();
        }
    };

    // Trivial AI solver
    const findMove = (cards, target) => {
        // Only checking Singles and pairs for this stripped down demo AI
        if (target.type === HAND_TYPES.SINGLE) {
            // Find lowest single > target.value
            for (let i = cards.length - 1; i >= 0; i--) {
                if (cards[i].value > target.value) return [cards[i]];
            }
        }
        // If bomb, try bomb?
        // Fallback: Pass
        return null;
    };

    return (
        <div className="game-container">
            {/* Header / Settings */}
            <div className={`settings-panel ${settingsOpen ? 'open' : ''}`}>
                <h3>Audio Settings</h3>
                <button onClick={() => soundManager.toggleMusic(true)}>On</button>
                <button onClick={() => soundManager.toggleMusic(false)}>Off</button>
                <div>
                    <button onClick={() => soundManager.switchBgm(0)}>BGM 1</button>
                    <button onClick={() => soundManager.switchBgm(1)}>BGM 2</button>
                    <button onClick={() => soundManager.switchBgm(2)}>BGM 3</button>
                </div>
                <button className="close-btn" onClick={() => setSettingsOpen(false)}>X</button>
            </div>
            <button className="settings-btn" onClick={() => setSettingsOpen(true)}>⚙️</button>

            {/* Main Area */}
            {phase === 'menu' && (
                <div className="menu">
                    <h1>Dou Di Zhu 🎲</h1>
                    <button className="btn primary big" onClick={startGame}>Start Game</button>
                </div>
            )}

            {(phase === 'playing' || phase === 'bidding' || phase === 'dealing') && (
                <>
                    {/* Top Cards (Landlord Pool) */}
                    <div className="top-area">
                        {landlordCards.map((c, i) => (
                            // Show face up if playing
                            <Card key={i} card={c} isHidden={phase === 'bidding'} small />
                        ))}
                    </div>

                    {/* Opponents */}
                    <div className="opponent left">
                        <div className="avatar">🤖 {players[2].role === 'landlord' && '🎩'}</div>
                        <Hand cards={players[2].cards} isLocal={false} />
                        <div className="info">{players[2].cards.length} Cards</div>
                        {turnIndex === 2 && <div className="turn-indicator">Thinking...</div>}
                    </div>

                    <div className="opponent right">
                        <div className="avatar">🤖 {players[1].role === 'landlord' && '🎩'}</div>
                        <Hand cards={players[1].cards} isLocal={false} />
                        <div className="info">{players[1].cards.length} Cards</div>
                        {turnIndex === 1 && <div className="turn-indicator">Thinking...</div>}
                    </div>

                    {/* Table (Last Played) */}
                    <div className="table-center">
                        {lastHand && (
                            <div className="last-played-hand">
                                {lastHand.cards.map((c, i) => (
                                    <div key={i} style={{ display: 'inline-block', marginLeft: '-20px' }}>
                                        <Card card={c} small />
                                    </div>
                                ))}
                            </div>
                        )}
                        <div className="message-toast">{message}</div>
                    </div>

                    {/* Player */}
                    <div className="player-area">
                        {turnIndex === 0 && <div className="my-turn-glow"></div>}
                        <Hand
                            cards={players[0].cards}
                            isLocal={true}
                            onSelectionChange={setSelectedCards}
                            enabled={turnIndex === 0 && phase === 'playing'}
                        />
                        <Controls
                            phase={phase}
                            isTurn={turnIndex === 0}
                            canPlay={selectedCards.length > 0}
                            onPlay={onPlayArgs}
                            onPass={onPass}
                            onCall={() => handleBid(3)}
                            onRob={() => handleBid(3)} // Same for simplified
                            lastHand={lastHand}
                        />
                        <div className="avatar me">{players[0].role === 'landlord' && '🎩'} You</div>
                    </div>
                </>
            )}

            {phase === 'gameover' && (
                <div className="modal-overlay">
                    <div className="modal">
                        <h1>{gameResult}</h1>
                        <button onClick={startGame}>Play Again</button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Game;
