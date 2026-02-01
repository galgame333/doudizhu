import React from 'react';
import './Card.css';

const Card = ({ card, selected, onClick, showBack, small }) => {
    if (showBack) {
        return (
            <div className={`card card-back ${small ? 'card-small' : ''}`}>
                <div className="card-back-pattern">
                    <span>🎴</span>
                </div>
            </div>
        );
    }

    const isRed = card.isRed || card.isBigJoker;
    const isJoker = card.isJoker;

    return (
        <div
            className={`card ${selected ? 'selected' : ''} ${small ? 'card-small' : ''} ${isRed ? 'red' : 'black'}`}
            onClick={onClick}
        >
            <div className="card-content">
                {isJoker ? (
                    <div className="joker-content">
                        <span className="joker-text">{card.value}</span>
                        <span className="joker-icon">{card.isBigJoker ? '👑' : '🃏'}</span>
                    </div>
                ) : (
                    <>
                        <div className="card-corner top-left">
                            <span className="card-value">{card.value}</span>
                            <span className="card-suit">{card.suit}</span>
                        </div>
                        <div className="card-center">
                            <span className="card-suit-large">{card.suit}</span>
                        </div>
                        <div className="card-corner bottom-right">
                            <span className="card-value">{card.value}</span>
                            <span className="card-suit">{card.suit}</span>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default Card;
