import React from 'react';
import './Card.css';

const SUIT_ICONS = {
    'd': '♦',
    'c': '♣',
    'h': '♥',
    's': '♠',
    'joker': 'JOKER'
};

const Card = ({ card, selected, onClick, isHidden, small }) => {
    if (isHidden) {
        return (
            <div className={`card back ${small ? 'small' : ''}`}>
                <div className="pattern"></div>
            </div>
        );
    }

    const isRed = card.suit === 'h' || card.suit === 'd' || card.rank === 'RedJoker';
    const displayRank = card.rank === 'BlackJoker' ? 'JOKER' : card.rank === 'RedJoker' ? 'JOKER' : card.rank;

    return (
        <div
            className={`card ${selected ? 'selected' : ''} ${small ? 'small' : ''}`}
            onClick={() => onClick && onClick(card)}
        >
            <div className={`card-content ${isRed ? 'red' : 'black'}`}>
                <div className="top-left">
                    <div className="rank">{displayRank}</div>
                    <div className="suit">{SUIT_ICONS[card.suit]}</div>
                </div>

                <div className="center-suit">
                    {card.suit !== 'joker' && SUIT_ICONS[card.suit]}
                    {card.suit === 'joker' && (card.rank === 'RedJoker' ? '👹' : '🤡')}
                </div>

                <div className="bottom-right">
                    <div className="rank">{displayRank}</div>
                    <div className="suit">{SUIT_ICONS[card.suit]}</div>
                </div>
            </div>
        </div>
    );
};

export default Card;
