import React from 'react';
import Card from './Card';
import './CardHand.css';

const CardHand = ({
    cards,
    selectedCards = [],
    onCardClick,
    isPlayer = false,
    showCards = true,
    position = 'bottom',
    playerName = '',
    isLandlord = false,
    cardsPlayed = [],
    message = '',
    isCurrentPlayer = false
}) => {
    const handleCardClick = (card) => {
        if (isPlayer && onCardClick) {
            onCardClick(card);
        }
    };

    const isSelected = (card) => {
        return selectedCards.some(c => c.id === card.id);
    };

    return (
        <div className={`card-hand ${position} ${isCurrentPlayer ? 'current-player' : ''}`}>
            <div className="player-info">
                <span className="player-name">
                    {playerName}
                    {isLandlord && <span className="landlord-badge">👑 地主</span>}
                </span>
                <span className="card-count">剩余 {cards.length} 张</span>
            </div>

            {message && (
                <div className="player-message">
                    <span>{message}</span>
                </div>
            )}

            {cardsPlayed.length > 0 && (
                <div className="cards-played">
                    {cardsPlayed.map((card, index) => (
                        <Card
                            key={card.id}
                            card={card}
                            small={position !== 'bottom'}
                        />
                    ))}
                </div>
            )}

            <div className={`cards-container ${position}`}>
                {cards.map((card, index) => (
                    <div
                        key={card.id}
                        className="card-wrapper"
                        style={{
                            marginLeft: index > 0 ? (position === 'bottom' ? '-40px' : '-30px') : '0',
                            zIndex: index
                        }}
                    >
                        <Card
                            card={card}
                            selected={isPlayer && isSelected(card)}
                            onClick={() => handleCardClick(card)}
                            showBack={!showCards}
                            small={position !== 'bottom'}
                        />
                    </div>
                ))}
            </div>
        </div>
    );
};

export default CardHand;
