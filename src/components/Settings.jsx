import React, { useState } from 'react';
import './Settings.css';

const Settings = ({
    isOpen,
    onClose,
    bgMusicEnabled,
    setBgMusicEnabled,
    soundEnabled,
    setSoundEnabled,
    bgMusicList,
    currentBgMusicIndex,
    onChangeBgMusic,
    onRestartGame
}) => {
    if (!isOpen) return null;

    return (
        <div className="settings-overlay" onClick={onClose}>
            <div className="settings-modal" onClick={e => e.stopPropagation()}>
                <div className="settings-header">
                    <h2>⚙️ 游戏设置</h2>
                    <button className="close-btn" onClick={onClose}>✕</button>
                </div>

                <div className="settings-content">
                    <div className="settings-section">
                        <h3>🔊 音效设置</h3>
                        <div className="setting-item">
                            <span>游戏音效</span>
                            <label className="switch">
                                <input
                                    type="checkbox"
                                    checked={soundEnabled}
                                    onChange={(e) => setSoundEnabled(e.target.checked)}
                                />
                                <span className="slider"></span>
                            </label>
                        </div>
                    </div>

                    <div className="settings-section">
                        <h3>🎵 背景音乐</h3>
                        <div className="setting-item">
                            <span>开启背景音乐</span>
                            <label className="switch">
                                <input
                                    type="checkbox"
                                    checked={bgMusicEnabled}
                                    onChange={(e) => setBgMusicEnabled(e.target.checked)}
                                />
                                <span className="slider"></span>
                            </label>
                        </div>

                        <div className="music-list">
                            <span className="music-label">选择音乐：</span>
                            {bgMusicList.map((music, index) => (
                                <button
                                    key={index}
                                    className={`music-btn ${currentBgMusicIndex === index ? 'active' : ''}`}
                                    onClick={() => onChangeBgMusic(index)}
                                >
                                    {index === 0 && '🎵'}
                                    {index === 1 && '🎶'}
                                    {index === 2 && '🎸'}
                                    {music.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="settings-section">
                        <h3>🎮 游戏操作</h3>
                        <button className="restart-btn" onClick={onRestartGame}>
                            🔄 重新开始游戏
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Settings;
