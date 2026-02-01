import React from 'react';
import Card from './Card';
import './GameResult.css';

const GameResult = ({
    isOpen,
    isWin,
    isSpring,
    isLandlord,
    landlordCards,
    onPlayAgain,
    onClose
}) => {
    if (!isOpen) return null;

    const getResultMessage = () => {
        if (isSpring) {
            return isWin ? '🌸 春天！大获全胜！' : '🌸 被春天了...';
        }
        if (isWin) {
            return isLandlord ? '🎉 地主获胜！' : '🎉 农民获胜！';
        }
        return isLandlord ? '😢 地主失败...' : '😢 农民失败...';
    };

    const getResultClass = () => {
        return isWin ? 'result-win' : 'result-lose';
    };

    return (
        <div className="result-overlay">
            <div className={`result-modal ${getResultClass()}`}>
                <div className="result-icon">
                    {isWin ? '🏆' : '😔'}
                </div>

                <h2 className="result-title">{getResultMessage()}</h2>

                <div className="result-role">
                    你的身份：{isLandlord ? '👑 地主' : '👨‍🌾 农民'}
                </div>

                {landlordCards && landlordCards.length > 0 && (
                    <div className="landlord-cards-display">
                        <span className="landlord-cards-label">底牌：</span>
                        <div className="landlord-cards">
                            {landlordCards.map(card => (
                                <Card key={card.id} card={card} small />
                            ))}
                        </div>
                    </div>
                )}

                <div className="result-buttons">
                    <button className="play-again-btn" onClick={onPlayAgain}>
                        🔄 再来一局
                    </button>
                    <button className="close-result-btn" onClick={onClose}>
                        关闭
                    </button>
                </div>

                <div className="confetti-container">
                    {isWin && [...Array(20)].map((_, i) => (
                        <div
                            key={i}
                            className="confetti"
                            style={{
                                left: `${Math.random() * 100}%`,
                                animationDelay: `${Math.random() * 2}s`,
                                backgroundColor: ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ff6b6b'][i % 5]
                            }}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};

export default GameResult;
