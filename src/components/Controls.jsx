import React from 'react';
import './Controls.css';

const Controls = ({ phase, isTurn, canPlay, onPlay, onPass, onCall, onRob, lastHand }) => {
    if (!isTurn) return <div className="controls-placeholder">Waiting for others...</div>;

    return (
        <div className="controls">
            {phase === 'bidding' && (
                <div className="btn-group">
                    {/* Simplified bidding: Call/Pass or Rob/Pass depending on state. 
              Real DDZ has Call 1,2,3 or Call/Rob. We'll implement Call/Rob flow.
          */}
                    <button className="btn primary" onClick={() => onCall(3)}>叫地主 (Call)</button>
                    <button className="btn secondary" onClick={() => onCall(0)}>不叫 (Pass)</button>
                </div>
            )}

            {phase === 'playing' && (
                <div className="btn-group">
                    <button
                        className="btn play"
                        disabled={!canPlay}
                        onClick={onPlay}
                    >
                        出牌 (Play)
                    </button>

                    {/* Only allow pass if there is a hand to beat, unless you are strictly allowed contextually. 
              Usually if you lead (lastHand is null or yours), you cannot pass. 
          */}
                    {lastHand && lastHand.owner !== 'me' && (
                        <button className="btn pass" onClick={onPass}>不出 (Pass)</button>
                    )}

                    <button className="btn hint">提示 (Hint)</button>
                </div>
            )}
        </div>
    );
};

export default Controls;
