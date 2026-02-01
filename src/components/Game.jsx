import React, { useState, useEffect, useCallback } from 'react';
import CardHand from './CardHand';
import Settings from './Settings';
import GameResult from './GameResult';
import {
    createDeck,
    shuffleDeck,
    dealCards,
    sortCards,
    getCardType,
    getCardTypeName,
    canBeat,
    aiPlayCards,
    checkSpring,
    CARD_TYPES
} from '../utils/gameLogic';
import { audioManager } from '../utils/audioManager';
import './Game.css';

// 游戏阶段
const GAME_PHASES = {
    DEALING: 'dealing',
    CALLING: 'calling',
    PLAYING: 'playing',
    ENDED: 'ended'
};

const Game = () => {
    // 游戏状态
    const [gamePhase, setGamePhase] = useState(GAME_PHASES.DEALING);
    const [players, setPlayers] = useState([
        { name: '你', cards: [], isPlayer: true },
        { name: '电脑1', cards: [], isPlayer: false },
        { name: '电脑2', cards: [], isPlayer: false }
    ]);
    const [landlordCards, setLandlordCards] = useState([]);
    const [landlordIndex, setLandlordIndex] = useState(-1);
    const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
    const [selectedCards, setSelectedCards] = useState([]);
    const [lastPlayedCards, setLastPlayedCards] = useState([]);
    const [lastPlayerIndex, setLastPlayerIndex] = useState(-1);
    const [playersPlayedCards, setPlayersPlayedCards] = useState([[], [], []]);
    const [playerMessages, setPlayerMessages] = useState(['', '', '']);
    const [passCount, setPassCount] = useState(0);
    const [playHistory, setPlayHistory] = useState([]);

    // 叫地主状态
    const [callScore, setCallScore] = useState(0);
    const [callingPlayerIndex, setCallingPlayerIndex] = useState(0);
    const [callHistory, setCallHistory] = useState([]);

    // UI状态
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [resultOpen, setResultOpen] = useState(false);
    const [gameResult, setGameResult] = useState({ isWin: false, isSpring: false });

    // 音频状态
    const [bgMusicEnabled, setBgMusicEnabled] = useState(true);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [currentBgMusicIndex, setCurrentBgMusicIndex] = useState(0);
    const [audioInitialized, setAudioInitialized] = useState(false);

    // 初始化音频
    const initAudio = useCallback(async () => {
        if (!audioInitialized) {
            await audioManager.init();
            setAudioInitialized(true);
            if (bgMusicEnabled) {
                audioManager.playBackgroundMusic(currentBgMusicIndex);
            }
        }
    }, [audioInitialized, bgMusicEnabled, currentBgMusicIndex]);

    // 开始新游戏
    const startNewGame = useCallback(async () => {
        await initAudio();

        setGamePhase(GAME_PHASES.DEALING);
        setLandlordIndex(-1);
        setCurrentPlayerIndex(0);
        setSelectedCards([]);
        setLastPlayedCards([]);
        setLastPlayerIndex(-1);
        setPlayersPlayedCards([[], [], []]);
        setPlayerMessages(['', '', '']);
        setPassCount(0);
        setCallScore(0);
        setCallingPlayerIndex(0);
        setCallHistory([]);
        setPlayHistory([]);
        setResultOpen(false);

        // 发牌
        const deck = shuffleDeck(createDeck());
        const { player1Cards, player2Cards, player3Cards, landlordCards: lCards } = dealCards(deck);

        setLandlordCards(lCards);

        // 模拟发牌动画
        const newPlayers = [
            { ...players[0], cards: [] },
            { ...players[1], cards: [] },
            { ...players[2], cards: [] }
        ];
        setPlayers(newPlayers);

        // 逐张发牌
        const allCards = [player1Cards, player2Cards, player3Cards];
        for (let i = 0; i < 17; i++) {
            await new Promise(resolve => setTimeout(resolve, 50));
            audioManager.playSound('deal');

            setPlayers(prev => [
                { ...prev[0], cards: sortCards([...prev[0].cards, allCards[0][i]]) },
                { ...prev[1], cards: sortCards([...prev[1].cards, allCards[1][i]]) },
                { ...prev[2], cards: sortCards([...prev[2].cards, allCards[2][i]]) }
            ]);
        }

        // 随机决定谁先叫地主
        const firstCaller = Math.floor(Math.random() * 3);
        setCallingPlayerIndex(firstCaller);
        setCurrentPlayerIndex(firstCaller);

        setTimeout(() => {
            setGamePhase(GAME_PHASES.CALLING);
        }, 500);
    }, [players, initAudio]);

    // 组件挂载时开始游戏
    useEffect(() => {
        startNewGame();
    }, []);

    // AI叫地主逻辑
    const aiCallLandlord = useCallback((playerIndex) => {
        // 简单AI：根据手牌质量决定是否叫地主
        const playerCards = players[playerIndex].cards;
        let score = 0;

        // 计算手牌价值
        playerCards.forEach(card => {
            if (card.isJoker) score += 4;
            if (card.numValue === 15) score += 2; // 2
            if (card.numValue === 14) score += 1; // A
        });

        // 检查炸弹
        const valueCount = {};
        playerCards.forEach(c => valueCount[c.numValue] = (valueCount[c.numValue] || 0) + 1);
        Object.values(valueCount).forEach(count => {
            if (count === 4) score += 3;
        });

        const shouldCall = score >= 6 + Math.random() * 4;
        const newScore = shouldCall ? Math.min(callScore + 1, 3) : 0;

        return { shouldCall, score: newScore };
    }, [players, callScore]);

    // 处理叫地主阶段
    useEffect(() => {
        if (gamePhase !== GAME_PHASES.CALLING) return;
        if (currentPlayerIndex === 0) return; // 玩家自己叫

        const timer = setTimeout(() => {
            const { shouldCall, score } = aiCallLandlord(currentPlayerIndex);

            if (shouldCall && score > callScore) {
                setCallScore(score);
                setCallHistory(prev => [...prev, { playerIndex: currentPlayerIndex, score }]);
                setPlayerMessages(prev => {
                    const newMessages = [...prev];
                    newMessages[currentPlayerIndex] = score === 3 ? '抢地主！' : `${score}分`;
                    return newMessages;
                });
                audioManager.playSound(score === 3 ? 'grabLandlord' : 'callLandlord');

                if (score === 3) {
                    // 直接成为地主
                    becomeLandlord(currentPlayerIndex);
                    return;
                }
            } else {
                setCallHistory(prev => [...prev, { playerIndex: currentPlayerIndex, score: 0 }]);
                setPlayerMessages(prev => {
                    const newMessages = [...prev];
                    newMessages[currentPlayerIndex] = '不叫';
                    return newMessages;
                });
                audioManager.playSound('pass');
            }

            // 检查是否所有人都叫过
            const newCallHistory = [...callHistory, { playerIndex: currentPlayerIndex, score: shouldCall ? score : 0 }];
            if (newCallHistory.length >= 3) {
                // 找出最高分的玩家
                const maxScore = Math.max(...newCallHistory.map(c => c.score));
                if (maxScore > 0) {
                    const winner = newCallHistory.find(c => c.score === maxScore);
                    becomeLandlord(winner.playerIndex);
                } else {
                    // 没人叫，重新发牌
                    startNewGame();
                }
                return;
            }

            // 下一个玩家
            setCurrentPlayerIndex((currentPlayerIndex + 1) % 3);
        }, 1500);

        return () => clearTimeout(timer);
    }, [gamePhase, currentPlayerIndex, callScore, callHistory, aiCallLandlord, startNewGame]);

    // 成为地主
    const becomeLandlord = (playerIndex) => {
        setLandlordIndex(playerIndex);

        // 地主获得底牌
        setPlayers(prev => {
            const newPlayers = [...prev];
            newPlayers[playerIndex] = {
                ...newPlayers[playerIndex],
                cards: sortCards([...newPlayers[playerIndex].cards, ...landlordCards])
            };
            return newPlayers;
        });

        setTimeout(() => {
            setPlayerMessages(['', '', '']);
            setGamePhase(GAME_PHASES.PLAYING);
            setCurrentPlayerIndex(playerIndex);
        }, 1000);
    };

    // 玩家叫地主
    const handleCall = (score) => {
        if (gamePhase !== GAME_PHASES.CALLING || currentPlayerIndex !== 0) return;

        if (score > 0) {
            setCallScore(score);
            setCallHistory(prev => [...prev, { playerIndex: 0, score }]);
            setPlayerMessages(prev => {
                const newMessages = [...prev];
                newMessages[0] = score === 3 ? '抢地主！' : `${score}分`;
                return newMessages;
            });
            audioManager.playSound(score === 3 ? 'grabLandlord' : 'callLandlord');

            if (score === 3) {
                becomeLandlord(0);
                return;
            }
        } else {
            setCallHistory(prev => [...prev, { playerIndex: 0, score: 0 }]);
            setPlayerMessages(prev => {
                const newMessages = [...prev];
                newMessages[0] = '不叫';
                return newMessages;
            });
            audioManager.playSound('pass');
        }

        // 检查是否所有人都叫过
        const newCallHistory = [...callHistory, { playerIndex: 0, score }];
        if (newCallHistory.length >= 3) {
            const maxScore = Math.max(...newCallHistory.map(c => c.score));
            if (maxScore > 0) {
                const winner = newCallHistory.find(c => c.score === maxScore);
                becomeLandlord(winner.playerIndex);
            } else {
                startNewGame();
            }
            return;
        }

        setCurrentPlayerIndex(1);
    };

    // 选择卡牌
    const handleCardClick = (card) => {
        if (gamePhase !== GAME_PHASES.PLAYING || currentPlayerIndex !== 0) return;

        setSelectedCards(prev => {
            const isSelected = prev.some(c => c.id === card.id);
            if (isSelected) {
                return prev.filter(c => c.id !== card.id);
            } else {
                return [...prev, card];
            }
        });
    };

    // 出牌
    const playCards = () => {
        if (selectedCards.length === 0) return;

        const cardType = getCardType(selectedCards);
        if (cardType.type === CARD_TYPES.INVALID) {
            setPlayerMessages(prev => {
                const newMessages = [...prev];
                newMessages[0] = '无效牌型！';
                return newMessages;
            });
            setTimeout(() => {
                setPlayerMessages(prev => {
                    const newMessages = [...prev];
                    newMessages[0] = '';
                    return newMessages;
                });
            }, 1000);
            return;
        }

        // 检查是否能打过上家
        if (lastPlayedCards.length > 0 && lastPlayerIndex !== 0) {
            if (!canBeat(selectedCards, lastPlayedCards)) {
                setPlayerMessages(prev => {
                    const newMessages = [...prev];
                    newMessages[0] = '打不过上家！';
                    return newMessages;
                });
                setTimeout(() => {
                    setPlayerMessages(prev => {
                        const newMessages = [...prev];
                        newMessages[0] = '';
                        return newMessages;
                    });
                }, 1000);
                return;
            }
        }

        // 出牌
        executePlay(0, selectedCards);
    };

    // 过牌
    const passPlay = () => {
        if (lastPlayerIndex === 0 || lastPlayedCards.length === 0) {
            setPlayerMessages(prev => {
                const newMessages = [...prev];
                newMessages[0] = '你必须出牌！';
                return newMessages;
            });
            setTimeout(() => {
                setPlayerMessages(prev => {
                    const newMessages = [...prev];
                    newMessages[0] = '';
                    return newMessages;
                });
            }, 1000);
            return;
        }

        audioManager.playSound('pass');
        setPlayerMessages(prev => {
            const newMessages = [...prev];
            newMessages[0] = '不出';
            return newMessages;
        });
        setPassCount(prev => prev + 1);
        setCurrentPlayerIndex(1);
        setPlayersPlayedCards(prev => {
            const newCards = [...prev];
            newCards[0] = [];
            return newCards;
        });
    };

    // 执行出牌
    const executePlay = (playerIndex, cards) => {
        const cardType = getCardType(cards);

        // 播放音效
        audioManager.playSoundByCardType(cardType.type);

        // 显示牌型名称
        const typeName = getCardTypeName(cards);
        setPlayerMessages(prev => {
            const newMessages = [...prev];
            newMessages[playerIndex] = typeName;
            return newMessages;
        });

        // 更新状态
        setLastPlayedCards(cards);
        setLastPlayerIndex(playerIndex);
        setPassCount(0);
        setPlayersPlayedCards(prev => {
            const newCards = [...prev];
            newCards[playerIndex] = cards;
            return newCards;
        });

        // 从手牌中移除
        setPlayers(prev => {
            const newPlayers = [...prev];
            const cardIds = cards.map(c => c.id);
            newPlayers[playerIndex] = {
                ...newPlayers[playerIndex],
                cards: newPlayers[playerIndex].cards.filter(c => !cardIds.includes(c.id))
            };
            return newPlayers;
        });

        // 记录历史
        setPlayHistory(prev => [...prev, { playerIndex, cards }]);
        setSelectedCards([]);

        // 检查游戏结束
        setTimeout(() => {
            const newCards = players[playerIndex].cards.filter(c => !cards.map(cc => cc.id).includes(c.id));
            if (newCards.length === 0) {
                endGame(playerIndex);
                return;
            }

            // 下一个玩家
            setCurrentPlayerIndex((playerIndex + 1) % 3);
        }, 500);
    };

    // AI出牌
    useEffect(() => {
        if (gamePhase !== GAME_PHASES.PLAYING) return;
        if (currentPlayerIndex === 0) return;

        const timer = setTimeout(() => {
            const playerCards = players[currentPlayerIndex].cards;
            const isFirstPlay = lastPlayedCards.length === 0 || lastPlayerIndex === currentPlayerIndex;

            // 检查轮空
            if (passCount >= 2 && lastPlayerIndex === currentPlayerIndex) {
                setLastPlayedCards([]);
                setPassCount(0);
            }

            const aiCards = aiPlayCards(
                playerCards,
                isFirstPlay ? [] : lastPlayedCards,
                isFirstPlay
            );

            if (aiCards && aiCards.length > 0) {
                executePlay(currentPlayerIndex, aiCards);
            } else {
                // 不出
                audioManager.playSound('cantPlay');
                setPlayerMessages(prev => {
                    const newMessages = [...prev];
                    newMessages[currentPlayerIndex] = '要不起';
                    return newMessages;
                });
                setPassCount(prev => prev + 1);
                setPlayersPlayedCards(prev => {
                    const newCards = [...prev];
                    newCards[currentPlayerIndex] = [];
                    return newCards;
                });

                // 检查是否两家都不出
                if (passCount + 1 >= 2) {
                    setLastPlayedCards([]);
                    setPassCount(0);
                }

                setCurrentPlayerIndex((currentPlayerIndex + 1) % 3);
            }
        }, 1200);

        return () => clearTimeout(timer);
    }, [gamePhase, currentPlayerIndex, players, lastPlayedCards, lastPlayerIndex, passCount]);

    // 游戏结束
    const endGame = (winnerIndex) => {
        setGamePhase(GAME_PHASES.ENDED);

        const isLandlordWin = winnerIndex === landlordIndex;
        const isPlayerWin = (winnerIndex === 0) ||
            (landlordIndex !== 0 && !isLandlordWin);

        const isSpring = checkSpring(landlordIndex, playHistory);

        setGameResult({
            isWin: isPlayerWin,
            isSpring,
            isLandlord: landlordIndex === 0
        });

        // 播放结束音效
        if (isSpring) {
            audioManager.playSound('spring');
        } else if (isPlayerWin) {
            audioManager.playSound('win');
        } else {
            audioManager.playSound('lose');
        }

        setTimeout(() => {
            setResultOpen(true);
        }, 1000);
    };

    // 音频控制
    const handleBgMusicChange = (enabled) => {
        setBgMusicEnabled(enabled);
        audioManager.setBgMusicEnabled(enabled);
    };

    const handleSoundChange = (enabled) => {
        setSoundEnabled(enabled);
        audioManager.setSoundEnabled(enabled);
    };

    const handleBgMusicSwitch = (index) => {
        setCurrentBgMusicIndex(index);
        audioManager.switchBackgroundMusic(index);
    };

    // 提示功能
    const handleHint = () => {
        if (gamePhase !== GAME_PHASES.PLAYING || currentPlayerIndex !== 0) return;

        const playerCards = players[0].cards;
        const isFirstPlay = lastPlayedCards.length === 0 || lastPlayerIndex === 0;

        const hintCards = aiPlayCards(playerCards, isFirstPlay ? [] : lastPlayedCards, isFirstPlay);

        if (hintCards && hintCards.length > 0) {
            setSelectedCards(hintCards);
        } else {
            setPlayerMessages(prev => {
                const newMessages = [...prev];
                newMessages[0] = '没有可出的牌';
                return newMessages;
            });
            setTimeout(() => {
                setPlayerMessages(prev => {
                    const newMessages = [...prev];
                    newMessages[0] = '';
                    return newMessages;
                });
            }, 1000);
        }
    };

    return (
        <div className="game-container" onClick={initAudio}>
            {/* 背景装饰 */}
            <div className="game-background">
                <div className="bg-pattern"></div>
                <div className="bg-glow"></div>
            </div>

            {/* 游戏标题 */}
            <header className="game-header">
                <h1>🃏 欢乐斗地主</h1>
                <button className="settings-btn" onClick={() => setSettingsOpen(true)}>
                    ⚙️ 设置
                </button>
            </header>

            {/* 底牌展示 */}
            {landlordIndex >= 0 && (
                <div className="landlord-cards-area">
                    <span className="landlord-cards-title">底牌</span>
                    <div className="landlord-cards-display">
                        {landlordCards.map(card => (
                            <div key={card.id} className="landlord-card-wrapper">
                                <div className={`mini-card ${card.isRed || card.isBigJoker ? 'red' : 'black'}`}>
                                    {card.isJoker ? card.value : `${card.suit}${card.value}`}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* 游戏桌面 */}
            <main className="game-table">
                {/* 电脑玩家1 (左边) */}
                <div className="player-area left">
                    <CardHand
                        cards={players[1].cards}
                        showCards={false}
                        position="left"
                        playerName={players[1].name}
                        isLandlord={landlordIndex === 1}
                        cardsPlayed={playersPlayedCards[1]}
                        message={playerMessages[1]}
                        isCurrentPlayer={currentPlayerIndex === 1 && gamePhase === GAME_PHASES.PLAYING}
                    />
                </div>

                {/* 电脑玩家2 (右边) */}
                <div className="player-area right">
                    <CardHand
                        cards={players[2].cards}
                        showCards={false}
                        position="right"
                        playerName={players[2].name}
                        isLandlord={landlordIndex === 2}
                        cardsPlayed={playersPlayedCards[2]}
                        message={playerMessages[2]}
                        isCurrentPlayer={currentPlayerIndex === 2 && gamePhase === GAME_PHASES.PLAYING}
                    />
                </div>

                {/* 中央区域 - 出的牌 */}
                <div className="center-area">
                    {gamePhase === GAME_PHASES.DEALING && (
                        <div className="dealing-message">发牌中...</div>
                    )}
                    {gamePhase === GAME_PHASES.CALLING && (
                        <div className="calling-message">叫地主阶段</div>
                    )}
                </div>

                {/* 玩家 (下方) */}
                <div className="player-area bottom">
                    <CardHand
                        cards={players[0].cards}
                        selectedCards={selectedCards}
                        onCardClick={handleCardClick}
                        isPlayer={true}
                        showCards={true}
                        position="bottom"
                        playerName={players[0].name}
                        isLandlord={landlordIndex === 0}
                        cardsPlayed={playersPlayedCards[0]}
                        message={playerMessages[0]}
                        isCurrentPlayer={currentPlayerIndex === 0 && gamePhase === GAME_PHASES.PLAYING}
                    />
                </div>
            </main>

            {/* 操作按钮 */}
            <div className="action-buttons">
                {gamePhase === GAME_PHASES.CALLING && currentPlayerIndex === 0 && (
                    <div className="calling-buttons">
                        <button className="action-btn call-btn" onClick={() => handleCall(0)}>
                            不叫
                        </button>
                        {callScore < 1 && (
                            <button className="action-btn call-btn highlight" onClick={() => handleCall(1)}>
                                1分
                            </button>
                        )}
                        {callScore < 2 && (
                            <button className="action-btn call-btn highlight" onClick={() => handleCall(2)}>
                                2分
                            </button>
                        )}
                        {callScore < 3 && (
                            <button className="action-btn call-btn grab" onClick={() => handleCall(3)}>
                                3分（抢地主）
                            </button>
                        )}
                    </div>
                )}

                {gamePhase === GAME_PHASES.PLAYING && currentPlayerIndex === 0 && (
                    <div className="playing-buttons">
                        <button className="action-btn hint-btn" onClick={handleHint}>
                            💡 提示
                        </button>
                        {(lastPlayedCards.length > 0 && lastPlayerIndex !== 0) && (
                            <button className="action-btn pass-btn" onClick={passPlay}>
                                不出
                            </button>
                        )}
                        <button
                            className="action-btn play-btn"
                            onClick={playCards}
                            disabled={selectedCards.length === 0}
                        >
                            出牌
                        </button>
                    </div>
                )}
            </div>

            {/* 设置面板 */}
            <Settings
                isOpen={settingsOpen}
                onClose={() => setSettingsOpen(false)}
                bgMusicEnabled={bgMusicEnabled}
                setBgMusicEnabled={handleBgMusicChange}
                soundEnabled={soundEnabled}
                setSoundEnabled={handleSoundChange}
                bgMusicList={audioManager.getBgMusicList()}
                currentBgMusicIndex={currentBgMusicIndex}
                onChangeBgMusic={handleBgMusicSwitch}
                onRestartGame={startNewGame}
            />

            {/* 游戏结果 */}
            <GameResult
                isOpen={resultOpen}
                isWin={gameResult.isWin}
                isSpring={gameResult.isSpring}
                isLandlord={gameResult.isLandlord}
                landlordCards={landlordCards}
                onPlayAgain={startNewGame}
                onClose={() => setResultOpen(false)}
            />
        </div>
    );
};

export default Game;
