export const RANKS = {
    3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9, 10: 10,
    J: 11, Q: 12, K: 13, A: 14, 2: 15, BlackJoker: 16, RedJoker: 17
};

export const SUITS = ['d', 'c', 'h', 's']; // diamonds, clubs, hearts, spades

export const HAND_TYPES = {
    SINGLE: 'SINGLE',
    PAIR: 'PAIR',
    TRIPLE: 'TRIPLE',
    TRIPLE_WITH_SINGLE: 'TRIPLE_WITH_SINGLE',
    TRIPLE_WITH_PAIR: 'TRIPLE_WITH_PAIR',
    STRAIGHT: 'STRAIGHT',
    PAIR_STRAIGHT: 'PAIR_STRAIGHT',
    PLANE: 'PLANE',
    PLANE_WITH_WINGS: 'PLANE_WITH_WINGS',
    BOMB: 'BOMB',
    ROCKET: 'ROCKET',
    FOUR_WITH_TWO: 'FOUR_WITH_TWO'
};

export function createDeck() {
    const deck = [];
    for (let rank in RANKS) {
        if (rank === 'BlackJoker' || rank === 'RedJoker') continue;
        for (const suit of SUITS) {
            deck.push({ rank, value: RANKS[rank], suit });
        }
    }
    deck.push({ rank: 'BlackJoker', value: 16, suit: 'joker' });
    deck.push({ rank: 'RedJoker', value: 17, suit: 'joker' });
    return deck;
}

export function shuffle(deck) {
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
}

export function sortHand(hand) {
    return hand.sort((a, b) => b.value - a.value);
}

// Logic to analyze hand type and value
// This is a simplified but robust checker for standard rules
export function analyzeHand(cards) {
    if (cards.length === 0) return null;
    const sorted = sortHand([...cards]);
    const len = sorted.length;

    // Frequency map
    const counts = {};
    sorted.forEach(c => counts[c.value] = (counts[c.value] || 0) + 1);
    const values = Object.keys(counts).map(Number).sort((a, b) => a - b);
    const maxCount = Math.max(...Object.values(counts));

    // Rocket
    if (len === 2 && sorted[0].value === 17 && sorted[1].value === 16) {
        return { type: HAND_TYPES.ROCKET, value: 100 };
    }

    // Bomb
    if (len === 4 && maxCount === 4) {
        return { type: HAND_TYPES.BOMB, value: sorted[0].value };
    }

    // Single
    if (len === 1) {
        return { type: HAND_TYPES.SINGLE, value: sorted[0].value };
    }

    // Pair
    if (len === 2 && maxCount === 2) {
        return { type: HAND_TYPES.PAIR, value: sorted[0].value };
    }

    // Triple
    if (len === 3 && maxCount === 3) {
        return { type: HAND_TYPES.TRIPLE, value: sorted[0].value };
    }

    // Triple with Single
    if (len === 4 && maxCount === 3) {
        const tripleVal = Number(Object.keys(counts).find(key => counts[key] === 3));
        return { type: HAND_TYPES.TRIPLE_WITH_SINGLE, value: tripleVal };
    }

    // Triple with Pair
    if (len === 5 && maxCount === 3 && Object.keys(counts).length === 2) {
        const tripleVal = Number(Object.keys(counts).find(key => counts[key] === 3));
        return { type: HAND_TYPES.TRIPLE_WITH_PAIR, value: tripleVal };
    }

    // Four with Two (Single or Pair)
    // 4+2 singles or 4+2 pairs (actually 4+1pair+1pair usually means 4+2 cards)
    // Standard rule: 4带2 (6 cards) or 4带2 pairs (8 cards)
    if (len === 6 && maxCount === 4) {
        const fourVal = Number(Object.keys(counts).find(key => counts[key] === 4));
        return { type: HAND_TYPES.FOUR_WITH_TWO, value: fourVal };
    }
    if (len === 8 && maxCount === 4 && Object.values(counts).filter(c => c >= 2).length >= 3) {
        // 4 (4 cards) + 2 pairs (4 cards) = 8
        const fourVal = Number(Object.keys(counts).find(key => counts[key] === 4));
        return { type: HAND_TYPES.FOUR_WITH_TWO, value: fourVal };
    }

    // Straights (Single)
    if (len >= 5 && maxCount === 1) {
        const isConsecutive = values.every((val, i) => i === 0 || val === values[i - 1] + 1);
        // 2 and Jokers cannot be in straight
        if (isConsecutive && values[values.length - 1] < 15) {
            return { type: HAND_TYPES.STRAIGHT, value: values[0] }; // Value is start of straight
        }
    }

    // Pair Straight (Consecutive Pairs)
    if (len >= 6 && len % 2 === 0 && maxCount === 2 && Object.keys(counts).length === len / 2) {
        const isConsecutive = values.every((val, i) => i === 0 || val === values[i - 1] + 1);
        if (isConsecutive && values[values.length - 1] < 15) {
            return { type: HAND_TYPES.PAIR_STRAIGHT, value: values[0] };
        }
    }

    // Aircraft (Consecutive Triples)
    // Checks for Plane and Plane with wings
    // Logic: Identify consecutive triples.
    const triples = values.filter(v => counts[v] >= 3);
    if (triples.length > 1) {
        // Check if triples are consecutive
        // This is a simplified check, might need more robust plane logic for complex edge cases
        // Simplification: We take the longest consecutive triple chain
        let longestChain = [];
        let currentChain = [triples[0]];
        for (let i = 1; i < triples.length; i++) {
            if (triples[i] === triples[i - 1] + 1 && triples[i] < 15) {
                currentChain.push(triples[i]);
            } else {
                if (currentChain.length > longestChain.length) longestChain = currentChain;
                currentChain = [triples[i]];
            }
        }
        if (currentChain.length > longestChain.length) longestChain = currentChain;

        const planeLen = longestChain.length;
        if (planeLen < 2) return null; // Needs at least 2 consecutive triples

        // Plane (no wings)
        if (len === planeLen * 3) {
            return { type: HAND_TYPES.PLANE, value: longestChain[0] };
        }

        // Plane with Singles (Wings)
        if (len === planeLen * 4) {
            return { type: HAND_TYPES.PLANE_WITH_WINGS, value: longestChain[0] };
        }

        // Plane with Pairs (Wings)
        if (len === planeLen * 5) {
            // Ensure the rest are pairs? Standard DDZ usually allows just cards, but strictly it's pairs logic often
            // Let's assume standard lax rules or check if remaining are pairs.
            // For simple implementation, we check length.
            return { type: HAND_TYPES.PLANE_WITH_WINGS, value: longestChain[0] };
        }
    }

    return null;
}

export function canBeat(lastHand, newCards) {
    const newLast = analyzeHand(newCards);
    if (!newLast) return false;

    if (newLast.type === HAND_TYPES.ROCKET) return true;
    if (lastHand.type === HAND_TYPES.ROCKET) return false;

    if (newLast.type === HAND_TYPES.BOMB) {
        if (lastHand.type !== HAND_TYPES.BOMB) return true;
        return newLast.value > lastHand.value;
    }

    if (lastHand.type === HAND_TYPES.BOMB) return false;

    if (lastHand.type !== newLast.type) return false;
    if (lastHand.type === HAND_TYPES.SINGLE || lastHand.type === HAND_TYPES.PAIR || lastHand.type === HAND_TYPES.TRIPLE) {
        return newLast.value > lastHand.value;
    }

    // For straights/planes, length must match
    // Actually, analyzeHand returns stripped value, we might need length check
    const sortedLast = sortHand([...lastHand.cards || []]); // Assuming lastHand passes the full object or we track length
    // We need to pass the actual cards of the last hand to be accurate, or store metadata
    // Let's assume lastHand is { type, value, length }

    if (lastHand.length !== newCards.length) return false;
    return newLast.value > lastHand.value;
}
