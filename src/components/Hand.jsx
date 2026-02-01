import React, { useState } from 'react';
import Card from './Card';
import './Hand.css';

const Hand = ({ cards, isLocal, onSelectionChange, enabled }) => {
    const [selectedIndices, setSelectedIndices] = useState([]);

    const toggleSelect = (index) => {
        if (!isLocal || !enabled) return;

        const newSelection = selectedIndices.includes(index)
            ? selectedIndices.filter(i => i !== index)
            : [...selectedIndices, index];

        setSelectedIndices(newSelection);

        // Map indices back to actual card objects
        const selectedCards = newSelection.sort((a, b) => a - b).map(i => cards[i]);
        if (onSelectionChange) {
            onSelectionChange(selectedCards);
        }
    };

    // If cards are reset (e.g. played), clear selection
    // We can do this via useEffect in parent or key change, 
    // but let's expose a simple clear logic or check if selection is valid.
    // Ideally, parent passes 'selectedCards' prop, but local state is snappier.
    // For simplicity, we assume 'cards' prop changes reference when hand updates.
    React.useEffect(() => {
        setSelectedIndices([]);
    }, [cards]);

    return (
        <div className={`hand ${isLocal ? 'local' : 'remote'}`}>
            {cards.map((card, index) => (
                <div key={`${card.rank}-${card.suit}-${index}`} style={{ zIndex: index }}>
                    <Card
                        card={card}
                        selected={selectedIndices.includes(index)}
                        onClick={() => toggleSelect(index)}
                        isHidden={!isLocal} // Remote players usually hidden, but we might pass empty cards for them in logic
                    />
                </div>
            ))}
            {!isLocal && cards.length === 0 && <div className="empty-hand">0 Cards</div>}
        </div>
    );
};

export default Hand;
