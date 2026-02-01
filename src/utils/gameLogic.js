// 斗地主游戏核心逻辑

// 牌型定义
export const CARD_TYPES = {
    SINGLE: 'single',           // 单牌
    PAIR: 'pair',               // 对子
    TRIPLE: 'triple',           // 三张
    TRIPLE_ONE: 'triple_one',   // 三带一
    TRIPLE_TWO: 'triple_two',   // 三带二
    STRAIGHT: 'straight',       // 顺子
    PAIR_STRAIGHT: 'pair_straight', // 连对
    AIRPLANE: 'airplane',       // 飞机
    AIRPLANE_WINGS: 'airplane_wings', // 飞机带翅膀
    FOUR_TWO: 'four_two',       // 四带二
    BOMB: 'bomb',               // 炸弹
    ROCKET: 'rocket',           // 王炸
    INVALID: 'invalid'          // 无效牌型
};

// 牌面值定义（用于比较大小）
export const CARD_VALUES = {
    '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10,
    'J': 11, 'Q': 12, 'K': 13, 'A': 14, '2': 15, '小王': 16, '大王': 17
};

// 花色定义
export const SUITS = ['♠', '♥', '♣', '♦'];

// 创建一副牌
export function createDeck() {
    const deck = [];
    const values = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];

    values.forEach(value => {
        SUITS.forEach(suit => {
            deck.push({
                id: `${suit}${value}`,
                value,
                suit,
                numValue: CARD_VALUES[value],
                isRed: suit === '♥' || suit === '♦'
            });
        });
    });

    // 添加大小王
    deck.push({ id: 'joker_small', value: '小王', suit: '', numValue: 16, isJoker: true, isSmallJoker: true });
    deck.push({ id: 'joker_big', value: '大王', suit: '', numValue: 17, isJoker: true, isBigJoker: true });

    return deck;
}

// 洗牌
export function shuffleDeck(deck) {
    const shuffled = [...deck];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// 发牌
export function dealCards(deck) {
    const player1Cards = sortCards(deck.slice(0, 17));
    const player2Cards = sortCards(deck.slice(17, 34));
    const player3Cards = sortCards(deck.slice(34, 51));
    const landlordCards = deck.slice(51, 54);

    return {
        player1Cards,
        player2Cards,
        player3Cards,
        landlordCards
    };
}

// 排序
export function sortCards(cards) {
    return [...cards].sort((a, b) => b.numValue - a.numValue);
}

// 获取选中牌的牌型
export function getCardType(cards) {
    if (!cards || cards.length === 0) return { type: CARD_TYPES.INVALID, mainValue: 0 };

    const sorted = sortCards([...cards]);
    const values = sorted.map(c => c.numValue);
    const valueCount = {};
    values.forEach(v => valueCount[v] = (valueCount[v] || 0) + 1);

    const counts = Object.values(valueCount).sort((a, b) => b - a);
    const uniqueValues = Object.keys(valueCount).map(Number).sort((a, b) => b - a);

    const len = cards.length;

    // 王炸
    if (len === 2 && sorted[0].isJoker && sorted[1].isJoker) {
        return { type: CARD_TYPES.ROCKET, mainValue: 17 };
    }

    // 单牌
    if (len === 1) {
        return { type: CARD_TYPES.SINGLE, mainValue: values[0] };
    }

    // 对子
    if (len === 2 && counts[0] === 2) {
        return { type: CARD_TYPES.PAIR, mainValue: values[0] };
    }

    // 三张
    if (len === 3 && counts[0] === 3) {
        return { type: CARD_TYPES.TRIPLE, mainValue: getValueByCount(valueCount, 3) };
    }

    // 炸弹
    if (len === 4 && counts[0] === 4) {
        return { type: CARD_TYPES.BOMB, mainValue: values[0] };
    }

    // 三带一
    if (len === 4 && counts[0] === 3 && counts[1] === 1) {
        return { type: CARD_TYPES.TRIPLE_ONE, mainValue: getValueByCount(valueCount, 3) };
    }

    // 三带二
    if (len === 5 && counts[0] === 3 && counts[1] === 2) {
        return { type: CARD_TYPES.TRIPLE_TWO, mainValue: getValueByCount(valueCount, 3) };
    }

    // 四带二（可以是两张单牌或两对）
    if (len === 6 && counts[0] === 4) {
        return { type: CARD_TYPES.FOUR_TWO, mainValue: getValueByCount(valueCount, 4) };
    }
    if (len === 8 && counts[0] === 4 && counts[1] === 2 && counts[2] === 2) {
        return { type: CARD_TYPES.FOUR_TWO, mainValue: getValueByCount(valueCount, 4) };
    }

    // 顺子（5张或以上连续的单牌，不包含2和王）
    if (len >= 5 && counts.every(c => c === 1)) {
        if (isConsecutive(uniqueValues) && !uniqueValues.includes(15) && !uniqueValues.includes(16) && !uniqueValues.includes(17)) {
            return { type: CARD_TYPES.STRAIGHT, mainValue: Math.max(...uniqueValues), length: len };
        }
    }

    // 连对（3对或以上连续的对子，不包含2和王）
    if (len >= 6 && len % 2 === 0 && counts.every(c => c === 2)) {
        if (isConsecutive(uniqueValues) && !uniqueValues.includes(15) && !uniqueValues.includes(16) && !uniqueValues.includes(17)) {
            return { type: CARD_TYPES.PAIR_STRAIGHT, mainValue: Math.max(...uniqueValues), length: len / 2 };
        }
    }

    // 飞机（两个或以上连续的三张）
    const tripleValues = getValuesByCount(valueCount, 3).sort((a, b) => a - b);
    if (tripleValues.length >= 2 && isConsecutive(tripleValues) &&
        !tripleValues.includes(15) && !tripleValues.includes(16) && !tripleValues.includes(17)) {
        const tripleCount = tripleValues.length;
        const otherCount = len - tripleCount * 3;

        // 纯飞机
        if (otherCount === 0) {
            return { type: CARD_TYPES.AIRPLANE, mainValue: Math.max(...tripleValues), length: tripleCount };
        }

        // 飞机带翅膀（单牌）
        if (otherCount === tripleCount) {
            return { type: CARD_TYPES.AIRPLANE_WINGS, mainValue: Math.max(...tripleValues), length: tripleCount, wingType: 'single' };
        }

        // 飞机带翅膀（对子）
        if (otherCount === tripleCount * 2 && Object.values(valueCount).filter(v => v === 2 || v === 1).every((v, i, arr) => {
            const nonTriples = Object.entries(valueCount).filter(([k, val]) => val !== 3);
            return nonTriples.every(([k, val]) => val === 2 || val === 1);
        })) {
            const pairs = Object.entries(valueCount).filter(([k, v]) => v === 2 && !tripleValues.includes(Number(k)));
            if (pairs.length === tripleCount) {
                return { type: CARD_TYPES.AIRPLANE_WINGS, mainValue: Math.max(...tripleValues), length: tripleCount, wingType: 'pair' };
            }
        }
    }

    return { type: CARD_TYPES.INVALID, mainValue: 0 };
}

// 获取指定次数的牌值
function getValueByCount(valueCount, count) {
    for (const [value, c] of Object.entries(valueCount)) {
        if (c === count) return Number(value);
    }
    return 0;
}

// 获取所有指定次数的牌值
function getValuesByCount(valueCount, count) {
    const result = [];
    for (const [value, c] of Object.entries(valueCount)) {
        if (c === count) result.push(Number(value));
    }
    return result;
}

// 判断是否连续
function isConsecutive(values) {
    if (values.length < 2) return true;
    const sorted = [...values].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) {
        if (sorted[i] - sorted[i - 1] !== 1) return false;
    }
    return true;
}

// 比较两手牌，返回true表示当前牌可以打过上家
export function canBeat(currentCards, previousCards) {
    const currentType = getCardType(currentCards);
    const previousType = getCardType(previousCards);

    if (currentType.type === CARD_TYPES.INVALID) return false;
    if (previousType.type === CARD_TYPES.INVALID) return true;

    // 王炸最大
    if (currentType.type === CARD_TYPES.ROCKET) return true;
    if (previousType.type === CARD_TYPES.ROCKET) return false;

    // 炸弹大于非炸弹
    if (currentType.type === CARD_TYPES.BOMB && previousType.type !== CARD_TYPES.BOMB) return true;
    if (previousType.type === CARD_TYPES.BOMB && currentType.type !== CARD_TYPES.BOMB) return false;

    // 同类型比较
    if (currentType.type === previousType.type) {
        // 顺子和连对需要长度相同
        if (currentType.type === CARD_TYPES.STRAIGHT || currentType.type === CARD_TYPES.PAIR_STRAIGHT) {
            if (currentCards.length !== previousCards.length) return false;
        }
        // 飞机需要长度相同
        if (currentType.type === CARD_TYPES.AIRPLANE || currentType.type === CARD_TYPES.AIRPLANE_WINGS) {
            if (currentType.length !== previousType.length) return false;
        }
        return currentType.mainValue > previousType.mainValue;
    }

    return false;
}

// AI出牌逻辑
export function aiPlayCards(handCards, previousCards, isFirstPlay) {
    const cards = [...handCards];

    if (isFirstPlay || !previousCards || previousCards.length === 0) {
        // 首次出牌，优先出小牌
        return findSmallestValidPlay(cards);
    }

    // 跟牌
    const validPlay = findValidPlay(cards, previousCards);

    // 30%概率选择不出
    if (validPlay && Math.random() < 0.3 && !isFirstPlay) {
        const cardType = getCardType(validPlay);
        if (cardType.type !== CARD_TYPES.BOMB && cardType.type !== CARD_TYPES.ROCKET) {
            return null; // 要不起/过
        }
    }

    return validPlay;
}

// 找最小的可出牌
function findSmallestValidPlay(cards) {
    const sorted = sortCards(cards);

    // 优先出单牌
    if (sorted.length > 0) {
        return [sorted[sorted.length - 1]];
    }

    return null;
}

// 找可以打过上家的牌
function findValidPlay(cards, previousCards) {
    const previousType = getCardType(previousCards);
    const sorted = sortCards(cards);

    // 根据上家牌型找对应的牌
    switch (previousType.type) {
        case CARD_TYPES.SINGLE:
            return findSingle(sorted, previousType.mainValue);
        case CARD_TYPES.PAIR:
            return findPair(sorted, previousType.mainValue);
        case CARD_TYPES.TRIPLE:
            return findTriple(sorted, previousType.mainValue);
        case CARD_TYPES.TRIPLE_ONE:
            return findTripleOne(sorted, previousType.mainValue);
        case CARD_TYPES.TRIPLE_TWO:
            return findTripleTwo(sorted, previousType.mainValue);
        case CARD_TYPES.STRAIGHT:
            return findStraight(sorted, previousType.mainValue, previousCards.length);
        case CARD_TYPES.PAIR_STRAIGHT:
            return findPairStraight(sorted, previousType.mainValue, previousCards.length / 2);
        case CARD_TYPES.BOMB:
            return findBomb(sorted, previousType.mainValue) || findRocket(sorted);
        default:
            // 尝试用炸弹
            return findBomb(sorted, 0) || findRocket(sorted);
    }
}

// 找单牌
function findSingle(cards, minValue) {
    for (let i = cards.length - 1; i >= 0; i--) {
        if (cards[i].numValue > minValue) {
            return [cards[i]];
        }
    }
    return null;
}

// 找对子
function findPair(cards, minValue) {
    const valueCount = {};
    cards.forEach(c => valueCount[c.numValue] = (valueCount[c.numValue] || 0) + 1);

    for (let i = cards.length - 1; i >= 0; i--) {
        if (cards[i].numValue > minValue && valueCount[cards[i].numValue] >= 2) {
            return cards.filter(c => c.numValue === cards[i].numValue).slice(0, 2);
        }
    }
    return null;
}

// 找三张
function findTriple(cards, minValue) {
    const valueCount = {};
    cards.forEach(c => valueCount[c.numValue] = (valueCount[c.numValue] || 0) + 1);

    for (const [value, count] of Object.entries(valueCount)) {
        if (count >= 3 && Number(value) > minValue) {
            return cards.filter(c => c.numValue === Number(value)).slice(0, 3);
        }
    }
    return null;
}

// 找三带一
function findTripleOne(cards, minValue) {
    const triple = findTriple(cards, minValue);
    if (!triple) return null;

    const remaining = cards.filter(c => !triple.includes(c));
    if (remaining.length > 0) {
        return [...triple, remaining[remaining.length - 1]];
    }
    return null;
}

// 找三带二
function findTripleTwo(cards, minValue) {
    const triple = findTriple(cards, minValue);
    if (!triple) return null;

    const remaining = cards.filter(c => !triple.includes(c));
    const pair = findPair(remaining, 0);
    if (pair) {
        return [...triple, ...pair];
    }
    return null;
}

// 找顺子
function findStraight(cards, minValue, length) {
    const uniqueValues = [...new Set(cards.filter(c => c.numValue < 15).map(c => c.numValue))].sort((a, b) => a - b);

    for (let i = 0; i <= uniqueValues.length - length; i++) {
        let isValid = true;
        const startValue = uniqueValues[i];

        if (startValue + length - 1 > minValue) {
            for (let j = 0; j < length; j++) {
                if (uniqueValues[i + j] !== startValue + j) {
                    isValid = false;
                    break;
                }
            }

            if (isValid) {
                const result = [];
                for (let j = 0; j < length; j++) {
                    const card = cards.find(c => c.numValue === startValue + j && !result.includes(c));
                    if (card) result.push(card);
                }
                if (result.length === length) return result;
            }
        }
    }
    return null;
}

// 找连对
function findPairStraight(cards, minValue, pairCount) {
    const valueCount = {};
    cards.forEach(c => {
        if (c.numValue < 15) {
            valueCount[c.numValue] = (valueCount[c.numValue] || 0) + 1;
        }
    });

    const pairs = Object.entries(valueCount)
        .filter(([v, c]) => c >= 2)
        .map(([v]) => Number(v))
        .sort((a, b) => a - b);

    for (let i = 0; i <= pairs.length - pairCount; i++) {
        let isValid = true;
        const startValue = pairs[i];

        if (startValue + pairCount - 1 > minValue - pairCount + 1) {
            for (let j = 0; j < pairCount; j++) {
                if (pairs[i + j] !== startValue + j) {
                    isValid = false;
                    break;
                }
            }

            if (isValid && startValue + pairCount - 1 > minValue) {
                const result = [];
                for (let j = 0; j < pairCount; j++) {
                    const pairCards = cards.filter(c => c.numValue === startValue + j).slice(0, 2);
                    result.push(...pairCards);
                }
                if (result.length === pairCount * 2) return result;
            }
        }
    }
    return null;
}

// 找炸弹
function findBomb(cards, minValue) {
    const valueCount = {};
    cards.forEach(c => valueCount[c.numValue] = (valueCount[c.numValue] || 0) + 1);

    for (const [value, count] of Object.entries(valueCount)) {
        if (count === 4 && Number(value) > minValue) {
            return cards.filter(c => c.numValue === Number(value));
        }
    }
    return null;
}

// 找王炸
function findRocket(cards) {
    const smallJoker = cards.find(c => c.isSmallJoker);
    const bigJoker = cards.find(c => c.isBigJoker);
    if (smallJoker && bigJoker) {
        return [bigJoker, smallJoker];
    }
    return null;
}

// 获取牌型名称（中文）
export function getCardTypeName(cards) {
    const type = getCardType(cards);
    switch (type.type) {
        case CARD_TYPES.SINGLE: return '单牌';
        case CARD_TYPES.PAIR: return '对子';
        case CARD_TYPES.TRIPLE: return '三张';
        case CARD_TYPES.TRIPLE_ONE: return '三带一';
        case CARD_TYPES.TRIPLE_TWO: return '三带二';
        case CARD_TYPES.STRAIGHT: return '顺子';
        case CARD_TYPES.PAIR_STRAIGHT: return '连对';
        case CARD_TYPES.AIRPLANE: return '飞机';
        case CARD_TYPES.AIRPLANE_WINGS: return '飞机带翅膀';
        case CARD_TYPES.FOUR_TWO: return '四带二';
        case CARD_TYPES.BOMB: return '炸弹';
        case CARD_TYPES.ROCKET: return '王炸';
        default: return '无效';
    }
}

// 检查是否春天（地主把农民的牌出完，或农民没出过牌地主就赢了）
export function checkSpring(landlordIndex, playHistory) {
    const landlordPlays = playHistory.filter(p => p.playerIndex === landlordIndex && p.cards.length > 0);
    const farmerPlays = playHistory.filter(p => p.playerIndex !== landlordIndex && p.cards.length > 0);

    // 地主赢且农民没出过牌
    return farmerPlays.length === 0 && landlordPlays.length > 0;
}
