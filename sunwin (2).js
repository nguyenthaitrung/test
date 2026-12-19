// ==UserScript==
// @name         Tele: htlbecis tx av
// @namespace    https://sunwin.agency/
// @version      1.4.0
// @description  Sunwin QA — . Tele: htlbecis
// @author       htlbecis
// @match        *://play.sunwin.lotto/*
// @match        https://play.sunwin.lotto/*
// @match        *://play.sunwin.*/*
// @match        https://web.sunwin.*/*
// @match        *://*.sunwin.*/*
// @match        https://*.sunwin.*/*
// @include      *://web.sunwin.*/*
// @include      https://web.sunwin.*/*
// @include      /^https?:\/\/web\.sunwin\.[a-z0-9.]+\/.*$/
// @run-at       document-idle
// @grant        unsafeWindow
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addStyle
// @grant        GM_openInTab
// @noframes
// ==/UserScript==

(function () {
    'use strict';

    if (typeof window !== 'undefined' && window.top && window.self && window.self !== window.top) {
        return;
    }

    const win = (typeof unsafeWindow !== 'undefined' && unsafeWindow !== null) ? unsafeWindow : window;
    if (win.__COCOS_QA_INITIALIZED__) {
        return;
    }
    win.__COCOS_QA_INITIALIZED__ = true;

    let panelElement = null;
    let watermarkElement = null;

    const LS_KEY_CONFIG = '__TM_COCOS_QA_CONFIG_V3__';
    const LS_KEY_RELOAD_TEST = '__TM_COCOS_QA_RELOAD_TEST_V3__';

    function sunwinLoadSavedConfig() {
        try {
            const raw = localStorage.getItem(LS_KEY_CONFIG);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed.depositHistory)) {
                    parsed.depositHistory.forEach(d => {
                        if (d.type === 'CodePay' || d.type === 'CODEPAY') d.type = 'NicePay';
                        if (d.complainStatus === 'HAS_RESULT') d.complainStatus = 'PROCESSING';
                        d.isFromfetchActiveCodePay = true;
                    });
                }
                let savedBtnPos = (parsed.floatingBtnPos && Number.isFinite(parsed.floatingBtnPos.left) && Number.isFinite(parsed.floatingBtnPos.top)) ? parsed.floatingBtnPos : null;
                if (!savedBtnPos) {
                    try {
                        const rawPos = localStorage.getItem('__TM_SUNWIN_TOGGLE_POS__');
                        if (rawPos) savedBtnPos = JSON.parse(rawPos);
                    } catch (e) {}
                }
                return {
                    enabled: parsed.enabled !== false,
                    visualName: (typeof parsed.visualName === 'string' && parsed.visualName) ? parsed.visualName : "QA_Player_VIP",
                    visualBalance: Number.isFinite(parsed.visualBalance) ? parsed.visualBalance : 10000000,
                    resultMode: parsed.resultMode || "RANDOM",
                    winMultiplier: Number.isFinite(parsed.winMultiplier) ? parsed.winMultiplier : 1.98,
                    panelVisible: parsed.panelVisible !== false,
                    hideFloatingBtn: parsed.hideFloatingBtn !== undefined ? (parsed.hideFloatingBtn === true) : true,
                    floatingBtnPos: savedBtnPos,
                    pcHotkey: (typeof parsed.pcHotkey === 'string' && parsed.pcHotkey) ? parsed.pcHotkey : 'F2',
                    taiXiuHistory: Array.isArray(parsed.taiXiuHistory) ? parsed.taiXiuHistory : [],
                    rongHoHistory: Array.isArray(parsed.rongHoHistory) ? parsed.rongHoHistory : [],
                    depositHistory: Array.isArray(parsed.depositHistory) ? parsed.depositHistory : [],
                    withdrawalHistory: Array.isArray(parsed.withdrawalHistory) ? parsed.withdrawalHistory : [],
                    virtualBets: Array.isArray(parsed.virtualBets) ? parsed.virtualBets : [],
                    bankAccounts: Array.isArray(parsed.bankAccounts) ? parsed.bankAccounts : []
                };
            }
        } catch (e) {}
        let defPos = null;
        try {
            const rawPos = localStorage.getItem('__TM_SUNWIN_TOGGLE_POS__');
            if (rawPos) defPos = JSON.parse(rawPos);
        } catch (e) {}
        return {
            enabled: true,
            visualName: "QA_Player_VIP",
            visualBalance: 10000000,
            resultMode: "RANDOM",
            winMultiplier: 1.98,
            panelVisible: true,
            hideFloatingBtn: true,
            floatingBtnPos: defPos,
            pcHotkey: 'F2',
            taiXiuHistory: [],
            depositHistory: [],
            withdrawalHistory: [],
            virtualBets: [],
            bankAccounts: []
        };
    }

    function sunwinSaveConfig() {
        try {
            const payload = {
                enabled: state.visual.enabled,
                visualName: state.visual.name,
                visualBalance: state.visual.balance,
                resultMode: state.config.resultMode,
                winMultiplier: state.config.winMultiplier,
                panelVisible: state.config.panelVisible !== false,
                hideFloatingBtn: state.config.hideFloatingBtn === true,
                floatingBtnPos: state.config.floatingBtnPos || null,
                pcHotkey: state.config.pcHotkey || 'F2',
                taiXiuHistory: (state.visual.taiXiuHistory || []).slice(0, 100),
                rongHoHistory: (state.visual.rongHoHistory || []).slice(0, 100),
                depositHistory: (state.visual.depositHistory || []).slice(0, 50),
                withdrawalHistory: (state.visual.withdrawalHistory || []).slice(0, 50),
                virtualBets: (state.visual.virtualBets || []).slice(0, 50),
                bankAccounts: (state.visual.bankAccounts || []).slice(0, 10)
            };
            localStorage.setItem(LS_KEY_CONFIG, JSON.stringify(payload));
            if (payload.floatingBtnPos) {
                localStorage.setItem('__TM_SUNWIN_TOGGLE_POS__', JSON.stringify(payload.floatingBtnPos));
            }
        } catch (e) {}
    }

    const savedCfg = sunwinLoadSavedConfig();

    const state = {
        meta: {
            version: "1.0.0",
            appName: "Tele: htlbecis",
            updatedAt: new Date().toISOString()
        },

        real: {
            uid: null,
            name: null,
            balance: null,
            capturedAt: null
        },

        visual: {
            enabled: savedCfg.enabled,
            name: savedCfg.visualName,
            balance: (savedCfg.visualBalance != null && Number(savedCfg.visualBalance) >= 0) ? Number(savedCfg.visualBalance) : 0,
            virtualBets: savedCfg.virtualBets || [],
            activeQABets: [],
            taiXiuBet: null,
            taiXiuHistory: savedCfg.taiXiuHistory || [],
            rongHoHistory: savedCfg.rongHoHistory || [],
            depositHistory: savedCfg.depositHistory || [],
            withdrawalHistory: savedCfg.withdrawalHistory || [],
            bankAccounts: savedCfg.bankAccounts || []
        },

        runtime: {
            cc: null,
            cocosVersion: "3.6.3",
            renderer: null,
            canvas: null,
            entryScene: "db://assets/entrypoint/scenes/web.scene",
            currentScene: null,
            bundles: new Set(),
            modules: new Map(),
            classes: {},
            instances: {},
            uiNodes: {},
            resultPipeline: "NATIVE_TAIXIU_HOOK",
            resultPipelineDetail: "Native TaiXiuGameView.prototype.showResult & updateThisPlayerBetting hooked for local QA settlement; real SHOW_RESULT determines winner."
        },
        config: {
            resultMode: savedCfg.resultMode || "RANDOM",
            panelVisible: savedCfg.panelVisible !== false,
            hideFloatingBtn: savedCfg.hideFloatingBtn === true,
            floatingBtnPos: savedCfg.floatingBtnPos || null,
            pcHotkey: savedCfg.pcHotkey || 'F2',
            throttleInterval: 500,
            winMultiplier: savedCfg.winMultiplier || 1.98,
            withdrawalStatusMapping: {
                1: { color: "purple", label: "Đang xử lý", verified: true },
                2: { color: "yellow", label: "Đã chuyển", verified: true },
                3: { color: "orange", label: "Thất bại", verified: true },
                4: { color: "yellow", label: "Đã chuyển", verified: true },
                status: 1,
                stateText: "Đang xử lý",
                verified: true
            }
        },
        networkTrace: {
            realTransSent: 0,
            blockedBets: 0,
            blockedTaiXiuBets: 0,
            taiXiuBlocked: 0,
            topupBlocked: 0,
            withdrawalBlocked: 0,
            totalBlocked: 0,
            transactionsIntercepted: 0,
            transactionsMocked: 0,
            lastBlockedBet: null,
            lastBlockedTaiXiuBet: null
        },
        debugEvents: [],
        lastDiagnosticReport: ""
    };

    function sunwinUpdateUIConsole(event) {
        if (typeof document === 'undefined') return;
        const c = document.getElementById('qa-event-log') || (typeof panelElement !== 'undefined' && panelElement && panelElement.querySelector ? panelElement.querySelector('#qa-console') : null);
        if (!c) return;
        const line = document.createElement('div');
        line.innerText = `[${event.timestamp.split('T')[1].substring(0, 8)}] [${event.type}]`;
        c.appendChild(line);
        if (c.children && c.children.length > 50) c.removeChild(c.children[0]);
        else if (c.childNodes && c.childNodes.length > 50) c.removeChild(c.firstChild);
        c.scrollTop = c.scrollHeight;
    }

    function sunwinRenderVisualBalance() {
        if (typeof sunwinUpdateVisualUI === 'function') sunwinUpdateVisualUI();
        if (typeof sunwinUpdateBalanceInputs === 'function') sunwinUpdateBalanceInputs();
        if (state.runtime.classes.GameConfigManager?.cls) {
            state.runtime.classes.GameConfigManager.cls.gold = state.visual.balance;
        }
        sunwinSaveConfig();
    }

    function sunwinRenderVisualProfile() {
        if (typeof sunwinUpdateVisualUI === 'function') sunwinUpdateVisualUI();
        if (state.runtime.classes.GameConfigManager?.cls) {
            state.runtime.classes.GameConfigManager.cls.displayName = state.visual.name;
            state.runtime.classes.GameConfigManager.cls.username = state.visual.name;
        }
        sunwinSaveConfig();
    }

    const SENSITIVE_KEYS = [
        "token", "accesstoken", "refreshtoken", "authorization", "cookie",
        "password", "pass", "secret", "privatekey", "encryptionkey",
        "iv", "sessioncredential", "ssid", "jwt", "auth"
    ];

    function sunwinSanitizeForLog(val, depth = 0) {
        if (depth > 6 || val === null || val === undefined) return val;
        if (typeof val === "string") {
            if (/Bearer\s+[A-Za-z0-9\-_.]+/i.test(val) || /(?:jwt|token|sess)=/i.test(val)) {
                return "<REDACTED>";
            }
            return val;
        }
        if (Array.isArray(val)) {
            return val.map(item => sunwinSanitizeForLog(item, depth + 1));
        }
        if (typeof val === "object") {
            const clean = {};
            for (const [k, v] of Object.entries(val)) {
                const lk = k.toLowerCase();
                const isSensitive = SENSITIVE_KEYS.some(sk => lk.includes(sk));
                if (isSensitive) {
                    clean[k] = "<REDACTED>";
                } else {
                    clean[k] = sunwinSanitizeForLog(v, depth + 1);
                }
            }
            return clean;
        }
        return val;
    }

    function sunwinLogEvent(type, payload = {}) {
        const timestamp = new Date().toISOString();
        const safePayload = sunwinSanitizeForLog(payload);
        const event = { id: state.debugEvents.length + 1, timestamp, type, payload: safePayload };
        state.debugEvents.push(event);
        if (state.debugEvents.length > 300) {
            state.debugEvents.shift();
        }
        sunwinUpdateUIConsole(event);
    }

    // sunwinLogEvent("QA_LAYER_INITIALIZED", { enabled: state.visual.enabled, target: "https://web.sunwin.agency" });

    function sunwinFormatBalance(val) {
        if (!Number.isFinite(val)) val = 0;
        const stringUtils = state.runtime.classes.StringUtils ? state.runtime.classes.StringUtils.cls : null;
        if (stringUtils && typeof stringUtils.formatNumber === 'function') {
            try {
                return stringUtils.formatNumber(val);
            } catch (e) {}
        }

        for (var r = Math.abs(val), e = ""; r >= 1e3;) {
            var n = r % 1e3, o = n.toString();
            n < 10 ? o = "00" + o : n < 100 && (o = "0" + o);
            e = "," + o + e;
            r = Math.floor(r / 1e3);
        }
        return (val < 0 ? "-" : "") + (r + e);
    }

    function sunwinInspectExport(modName, key, val) {
        if (!val) return;

        if (key === "LobbyViewController" || (val.prototype && (typeof val.prototype.handleRefreshMoney === 'function' || typeof val.prototype.loadUserInfo === 'function'))) {
            let score = 0;
            const evidence = [];
            if (key === "LobbyViewController") { score += 40; evidence.push("key=LobbyViewController"); }
            if (modName && modName.includes("LobbyViewController")) { score += 20; evidence.push("modName=LobbyViewController"); }
            if (val.prototype) {
                if (typeof val.prototype.handleRefreshMoney === 'function') { score += 25; evidence.push("proto.handleRefreshMoney"); }
                if (typeof val.prototype.loadUserInfo === 'function') { score += 25; evidence.push("proto.loadUserInfo"); }
                if ('lb_tien' in val.prototype) { score += 10; evidence.push("proto.lb_tien"); }
                if ('lb_name' in val.prototype) { score += 10; evidence.push("proto.lb_name"); }
            }
            if (score >= 50) {
                state.runtime.classes.LobbyViewController = { cls: val, proto: val.prototype, confidence: score, evidence, sourceModule: modName };
                sunwinLogEvent("CLASS_DISCOVERED", { className: "LobbyViewController", confidence: score, evidence });
                sunwinApplyLobbyPatch(val);
            }
        }

        if (key === "GamePlayManager" || (val.prototype && (typeof val.prototype.sendRoomBet === 'function' || typeof val.prototype.sendQuickPlayWithBet === 'function'))) {
            let score = 0;
            const evidence = [];
            if (key === "GamePlayManager") { score += 40; evidence.push("key=GamePlayManager"); }
            if (modName && modName.includes("GamePlayManager")) { score += 20; evidence.push("modName=GamePlayManager"); }
            if (val.prototype) {
                if (typeof val.prototype.sendRoomBet === 'function') { score += 25; evidence.push("proto.sendRoomBet"); }
                if (typeof val.prototype.sendQuickPlayWithBet === 'function') { score += 25; evidence.push("proto.sendQuickPlayWithBet"); }
            }
            if (score >= 50) {
                state.runtime.classes.GamePlayManager = { cls: val, proto: val.prototype, confidence: score, evidence, sourceModule: modName };
                sunwinLogEvent("CLASS_DISCOVERED", { className: "GamePlayManager", confidence: score, evidence });
                sunwinApplyGamePlayManagerPatch(val);
            }
        }

        if ((key === "GameNetworkHandler" || (val && typeof val.send === 'function' && typeof val.IsSocketClosed === 'function')) && key !== "MiniGameNetworkHandler" && (!modName || !modName.includes("MiniGameNetworkHandler"))) {
            let score = 0;
            const evidence = [];
            if (key === "GameNetworkHandler") { score += 40; evidence.push("key=GameNetworkHandler"); }
            if (typeof val.send === 'function') { score += 30; evidence.push("obj.send"); }
            if (typeof val.IsSocketClosed === 'function') { score += 30; evidence.push("obj.IsSocketClosed"); }
            if (score >= 50) {
                state.runtime.classes.GameNetworkHandler = { cls: val, confidence: score, evidence, sourceModule: modName };
                sunwinLogEvent("CLASS_DISCOVERED", { className: "GameNetworkHandler", confidence: score, evidence });
                sunwinApplyGameNetworkHandlerPatch(val);
            }
        }

        if (key === "CommandManager" || (val.prototype && typeof val.prototype.executeCommand === 'function')) {
            let score = 0;
            const evidence = [];
            if (key === "CommandManager") { score += 40; evidence.push("key=CommandManager"); }
            if (val.prototype) {
                if (typeof val.prototype.executeCommand === 'function') { score += 35; evidence.push("proto.executeCommand"); }
                if (typeof val.prototype.onAck === 'function') { score += 25; evidence.push("proto.onAck"); }
            }
            if (score >= 50) {
                state.runtime.classes.CommandManager = { cls: val, proto: val.prototype, confidence: score, evidence, sourceModule: modName };
                sunwinLogEvent("CLASS_DISCOVERED", { className: "CommandManager", confidence: score, evidence });
                sunwinApplyCommandManagerPatch(val);
            }
        }

        if (key === "MessageManager" || (val.prototype && typeof val.prototype.sendMessage === 'function' && typeof val.prototype.initSocket === 'function')) {
            let score = 0;
            const evidence = [];
            if (key === "MessageManager") { score += 40; evidence.push("key=MessageManager"); }
            if (val.prototype) {
                if (typeof val.prototype.sendMessage === 'function') { score += 35; evidence.push("proto.sendMessage"); }
                if (typeof val.prototype.initSocket === 'function') { score += 25; evidence.push("proto.initSocket"); }
            }
            if (score >= 50) {
                state.runtime.classes.MessageManager = { cls: val, proto: val.prototype, confidence: score, evidence, sourceModule: modName };
                sunwinLogEvent("CLASS_DISCOVERED", { className: "MessageManager", confidence: score, evidence });
            }
        }

        if (key === "StringUtils" || (val && typeof val.formatNumber === 'function' && typeof val.formatMoneyNumber === 'function')) {
            let score = 0;
            const evidence = [];
            if (key === "StringUtils") { score += 50; evidence.push("key=StringUtils"); }
            if (typeof val.formatNumber === 'function') { score += 30; evidence.push("obj.formatNumber"); }
            if (typeof val.formatMoneyNumber === 'function') { score += 20; evidence.push("obj.formatMoneyNumber"); }
            if (score >= 50) {
                state.runtime.classes.StringUtils = { cls: val, confidence: score, evidence, sourceModule: modName };
                sunwinLogEvent("CLASS_DISCOVERED", { className: "StringUtils", confidence: score, evidence });
            }
        }

        if (key === "NapNganHangHistoryPopup" || (val.prototype && typeof val.prototype.fetchHistory === 'function' && ('lbl_sotienchuyen' in val.prototype || 'spr_qr' in val.prototype || (modName && modName.includes("NapNganHangHistoryPopup"))))) {
            state.runtime.classes.NapNganHangHistoryPopup = { cls: val, proto: val.prototype, confidence: 95, evidence: ["proto.fetchHistory", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "NapNganHangHistoryPopup", confidence: 95, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyNapNganHangHistoryPopupPatch(val);
        }
        if (key === "NapNganHangHistoryItemView" || (val.prototype && typeof val.prototype.show === 'function' && ('lbl_nganhang' in val.prototype || 'btn_detail' in val.prototype || 'lbl_chitietgd' in val.prototype || 'lbl_chinhanh' in val.prototype || (modName && modName.includes("NapNganHangHistoryItemView"))))) {
            state.runtime.classes.NapNganHangHistoryItemView = { cls: val, proto: val.prototype, confidence: 95, evidence: ["proto.show", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "NapNganHangHistoryItemView", confidence: 95, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyNapNganHangHistoryItemViewPatch(val);
        }

        if (key === "RutNganHangHistoryPopup" || (val.prototype && typeof val.prototype.fetchHistory === 'function' && ('lbl_amount' in val.prototype || 'bankAccID' in val.prototype || (modName && modName.includes("RutNganHangHistoryPopup"))))) {
            state.runtime.classes.RutNganHangHistoryPopup = { cls: val, proto: val.prototype, confidence: 95, evidence: ["proto.fetchHistory", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "RutNganHangHistoryPopup", confidence: 95, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyRutNganHangHistoryPopupPatch(val);
        }
        if (key === "RutNganHangHistoryItemView" || (val.prototype && typeof val.prototype.show === 'function' && ('lbl_amount' in val.prototype || (modName && modName.includes("RutNganHangHistoryItemView"))))) {
            state.runtime.classes.RutNganHangHistoryItemView = { cls: val, proto: val.prototype, confidence: 95, evidence: ["proto.show", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "RutNganHangHistoryItemView", confidence: 95, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
        }
        if (key === "WithdrawHistoryInfo") {
            state.runtime.classes.WithdrawHistoryInfo = { cls: val, confidence: 100, evidence: ["key=WithdrawHistoryInfo"], sourceModule: modName };
        }

        if (key === "MiniGameNetworkHandler" || (val && typeof val.send === 'function' && typeof val.IsSocketClosed === 'function' && (typeof val.IsDealerAccountTaixiu === 'function' || typeof val.IsDealerAccount === 'function' || (modName && modName.includes("MiniGameNetworkHandler"))))) {
            state.runtime.classes.MiniGameNetworkHandler = { cls: val, confidence: 100, evidence: ["send", "IsDealerAccountTaixiu", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "MiniGameNetworkHandler", confidence: 100, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyMiniGameNetworkHandlerPatch(val);
        }

        if (key === "TaiXiuGameView" || (val && val.prototype && typeof val.prototype.showResult === 'function' && typeof val.prototype.updateThisPlayerBetting === 'function')) {
            state.runtime.classes.TaiXiuGameView = { cls: val, proto: val.prototype, confidence: 100, evidence: ["proto.showResult", "proto.updateThisPlayerBetting", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "TaiXiuGameView", confidence: 100, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyTaiXiuGameViewPatch(val);
        }

        if (key === "TaiXiuBetHistoryView" || (val && val.prototype && typeof val.prototype.fetchHistory === 'function' && (typeof val.prototype.bindAndShowTXBetHistory === 'function' || typeof val.prototype.showBetHistory === 'function' || 'item_views' in val.prototype || (modName && modName.includes("TaiXiuBetHistoryView"))))) {
            state.runtime.classes.TaiXiuBetHistoryView = { cls: val, proto: val.prototype, confidence: 95, evidence: ["proto.fetchHistory", "proto.showBetHistory", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "TaiXiuBetHistoryView", confidence: 95, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyTaiXiuBetHistoryViewPatch(val);
        }

        if (key === "TaiXiuBetHistoryItemView" || (val && val.prototype && typeof val.prototype.show === 'function' && ('txt_phien_title' in val.prototype || 'EID_MAPPING_NAME' in val.prototype || (modName && modName.includes("TaiXiuBetHistoryItemView"))))) {
            state.runtime.classes.TaiXiuBetHistoryItemView = { cls: val, proto: val.prototype, confidence: 95, evidence: ["proto.show", "txt_phien_title", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "TaiXiuBetHistoryItemView", confidence: 95, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
        }

        if (key === "GameHTTPNetwork" || (val && typeof val.sendGET === 'function' && typeof val.sendRequest === 'function') || (modName && modName.includes("GameHTTPNetwork"))) {
            state.runtime.classes.GameHTTPNetwork = { cls: val, proto: val.prototype, confidence: 100, evidence: ["cls.sendGET", "cls.sendRequest", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "GameHTTPNetwork", confidence: 100, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyGameHTTPNetworkPatch(val);
        }

        if (key === "GameConfigManager" || (val && typeof val.createDepositSlipURL === 'function' && typeof val.createWithdrawSlipURL === 'function') || (modName && modName.includes("GameConfigManager"))) {
            state.runtime.classes.GameConfigManager = { cls: val, proto: val.prototype, confidence: 100, evidence: ["cls.createDepositSlipURL", "cls.createWithdrawSlipURL", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "GameConfigManager", confidence: 100, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyGameConfigManagerPatch(val);
        }

        if (key === "TopupPopup" || (val && val.prototype && ('tog_phuongThucNap' in val.prototype || typeof val.prototype.showNapNganHangHistoryPopup === 'function' || (modName && modName.includes("TopupPopup"))))) {
            state.runtime.classes.TopupPopup = { cls: val, proto: val.prototype, confidence: 95, evidence: ["proto.tog_phuongThucNap", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "TopupPopup", confidence: 95, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyTopupPopupPatch(val);
        }

        if (key === "NganHangTaoPhieuTopupView" || (val && val.prototype && typeof val.prototype.requestNapTien === 'function') || (modName && modName.includes("NganHangTaoPhieuTopupView"))) {
            state.runtime.classes.NganHangTaoPhieuTopupView = { cls: val, proto: val.prototype, confidence: 95, evidence: ["proto.requestNapTien", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "NganHangTaoPhieuTopupView", confidence: 95, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyNganHangTaoPhieuPatch(val);
        }

        if (key === "NganHangNapTayTopupView" || (val && val.prototype && typeof val.prototype.createCodePay === 'function') || (modName && modName.includes("NganHangNapTayTopupView"))) {
            state.runtime.classes.NganHangNapTayTopupView = { cls: val, proto: val.prototype, confidence: 95, evidence: ["proto.createCodePay", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "NganHangNapTayTopupView", confidence: 95, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyNganHangNapTayPatch(val);
        }

        if (key === "TheCaoTopupView" || (val && val.prototype && typeof val.prototype.requestNapThe === 'function') || (modName && modName.includes("TheCaoTopupView"))) {
            state.runtime.classes.TheCaoTopupView = { cls: val, proto: val.prototype, confidence: 95, evidence: ["proto.requestNapThe", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "TheCaoTopupView", confidence: 95, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyTheCaoTopupPatch(val);
        }

        if (key === "CashoutPopup" || (val && val.prototype && ('tog_phuongThucRut' in val.prototype || typeof val.prototype.showRutNganHangHistoryPopup === 'function' || (modName && modName.includes("CashoutPopup"))))) {
            state.runtime.classes.CashoutPopup = { cls: val, proto: val.prototype, confidence: 95, evidence: ["proto.tog_phuongThucRut", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "CashoutPopup", confidence: 95, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyCashoutPopupPatch(val);
        }

        if (key === "NganHangCashoutView" || (val && val.prototype && typeof val.prototype.requestRutTien === 'function') || (modName && modName.includes("NganHangCashoutView"))) {
            state.runtime.classes.NganHangCashoutView = { cls: val, proto: val.prototype, confidence: 95, evidence: ["proto.requestRutTien", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "NganHangCashoutView", confidence: 95, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyNganHangCashoutPatch(val);
        }

        if (key === "OTPCashoutHandler" || (val && val.prototype && typeof val.prototype.initWithdrawalSlip === 'function') || (modName && modName.includes("OTPCashoutHandler"))) {
            state.runtime.classes.OTPCashoutHandler = { cls: val, proto: val.prototype, confidence: 95, evidence: ["proto.initWithdrawalSlip", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "OTPCashoutHandler", confidence: 95, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyOTPCashoutHandlerPatch(val);
        }

        if (key === "TheCaoCashoutView" || (val && val.prototype && typeof val.prototype.requestRutThe === 'function') || (modName && modName.includes("TheCaoCashoutView"))) {
            state.runtime.classes.TheCaoCashoutView = { cls: val, proto: val.prototype, confidence: 95, evidence: ["proto.requestRutThe", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "TheCaoCashoutView", confidence: 95, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyTheCaoCashoutPatch(val);
        }

        if (key === "CryptoCashoutView" || (val && val.prototype && typeof val.prototype.requestCashout === 'function') || (modName && modName.includes("CryptoCashoutView"))) {
            state.runtime.classes.CryptoCashoutView = { cls: val, proto: val.prototype, confidence: 95, evidence: ["proto.requestCashout", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "CryptoCashoutView", confidence: 95, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyCryptoCashoutPatch(val);
        }

        if (key === "NapNganHangHistoryPopup" || (val && val.prototype && typeof val.prototype.fetchHistory === 'function' && ('viDienTuTopupView' in val.prototype || (modName && modName.includes("NapNganHangHistoryPopup"))))) {
            state.runtime.classes.NapNganHangHistoryPopup = { cls: val, proto: val.prototype, confidence: 95, evidence: ["proto.fetchHistory", "viDienTuTopupView", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "NapNganHangHistoryPopup", confidence: 95, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyNapNganHangHistoryPopupPatch(val);
        }

        if (key === "RutNganHangHistoryPopup" || (val && val.prototype && typeof val.prototype.fetchHistory === 'function' && ('detail' in val.prototype || (modName && modName.includes("RutNganHangHistoryPopup"))))) {
            state.runtime.classes.RutNganHangHistoryPopup = { cls: val, proto: val.prototype, confidence: 95, evidence: ["proto.fetchHistory", "detail", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "RutNganHangHistoryPopup", confidence: 95, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyRutNganHangHistoryPopupPatch(val);
        }

        if (key === "ProfilesPopup" || (val && val.prototype && ('lbl_username' in val.prototype || typeof val.prototype.setProfiles === 'function' || (modName && modName.includes("ProfilesPopup"))))) {
            state.runtime.classes.ProfilesPopup = { cls: val, proto: val.prototype, confidence: 100, evidence: ["proto.setProfiles", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "ProfilesPopup", confidence: 100, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyProfilesPopupPatch(val);
        }

        if (key === "GameHistoryPopup" || (val && val.prototype && ('spr_chuaphatsinhcuoc' in val.prototype || (modName && modName.includes("GameHistoryPopup"))))) {
            state.runtime.classes.GameHistoryPopup = { cls: val, proto: val.prototype, confidence: 100, evidence: ["proto.fetchHistory", modName || "[Anonymous]"], sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "GameHistoryPopup", confidence: 100, detectionMethod: "signature", sourceModule: modName || "[Anonymous]" });
            sunwinApplyGameHistoryPopupPatch(val);
        }

        // ── R3979L (Sicbo / XocDia) classes ──────────────────────────────────
        // Phải detect ở đây để getCls() trong IIFE tìm được qua state.runtime.classes

        if (key === "PlayerItem3979" || (val && val.prototype &&
            (typeof val.prototype.updateMoney === 'function') &&
            ('lblUserMoney' in val.prototype) &&
            ('_currMoney' in val.prototype || '_indexS' in val.prototype || typeof val.prototype.updateInfos === 'function'))) {
            state.runtime.classes.PlayerItem3979 = { cls: val, proto: val.prototype, confidence: 95, sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "PlayerItem3979", sourceModule: modName });
            // Áp patch ngay để hook updateMoney trước khi game gọi lần đầu
            try { sunwinApplyBTPlayerItemPatch(val); } catch(e) {}
        }

        if (key === "BTPlayerItem" || (val && val.prototype &&
            (typeof val.prototype.updateMoney === 'function') &&
            ('lblUserMoney' in val.prototype || '_userWallet' in val.prototype))) {
            state.runtime.classes.BTPlayerItem = { cls: val, proto: val.prototype, confidence: 95, sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "BTPlayerItem", sourceModule: modName });
            try { sunwinApplyBTPlayerItemPatch(val); } catch(e) {}
        }

        if (key === "BettingState3979" || (val && val.prototype &&
            (typeof val.prototype.onBettingBox === 'function' || typeof val.prototype._playerBetting === 'function' || typeof val.prototype.submitBet === 'function'))) {
            state.runtime.classes.BettingState3979 = { cls: val, proto: val.prototype, confidence: 95, sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "BettingState3979", sourceModule: modName });
            // Hook ngay khi detect (gọi tryAllHooks bao gồm cả socket+bs+cb)
            setTimeout(() => { try { win.sunwinSicboTryAllHooks && win.sunwinSicboTryAllHooks(); } catch(e) {} }, 0);
        }

        if (key === "CompoBet3979" || (val && val.prototype &&
            (typeof val.prototype.showResult === 'function' && typeof val.prototype.highlightWinBoxes === 'function'))) {
            state.runtime.classes.CompoBet3979 = { cls: val, proto: val.prototype, confidence: 95, sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "CompoBet3979", sourceModule: modName });
            setTimeout(() => { try { win.sunwinSicboTryAllHooks && win.sunwinSicboTryAllHooks(); } catch(e) {} }, 0);
        }

        if (key === "GameDirector3979" || (val && val.prototype &&
            ('bettingBoxes' in val.prototype || '_mapStateCompByName' in val.prototype || 'soundEngine' in val.prototype))) {
            state.runtime.classes.GameDirector3979 = { cls: val, proto: val.prototype, confidence: 95, sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "GameDirector3979", sourceModule: modName });
        }

        if (key === "SoundManager3979" || (val && val.prototype &&
            (typeof val.prototype.pushSicboBoxSound === 'function' || typeof val.prototype.winBetSound === 'function' || typeof val.prototype.openBox === 'function'))) {
            state.runtime.classes.SoundManager3979 = { cls: val, proto: val.prototype, confidence: 95, sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "SoundManager3979", sourceModule: modName });
        }

        if (key === "FinishState3979" || (val && val.prototype &&
            (typeof val.prototype.showPlayerWinBetBoxes === 'function' || typeof val.prototype.createActionReturnWinChipToPlayerFromWinBox === 'function'))) {
            state.runtime.classes.FinishState3979 = { cls: val, proto: val.prototype, confidence: 95, sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "FinishState3979", sourceModule: modName });
        }

        // SqueezeShowResultState3979 — class THẬT gọi showWinnerResults (xác nhận từ notes 2026-11-25)
        if (key === "SqueezeShowResultState3979" || (val && val.prototype &&
            typeof val.prototype.showWinnerResults === 'function' &&
            !state.runtime.classes.SqueezeShowResultState3979)) {
            state.runtime.classes.SqueezeShowResultState3979 = { cls: val, proto: val.prototype, confidence: 99, sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "SqueezeShowResultState3979", sourceModule: modName });
            // Hook onLoad để cache instance ngay khi tạo
            if (!val.prototype.__swSQOnLoadHooked) {
                val.prototype.__swSQOnLoadHooked = true;
                const _origSQOL = val.prototype.onLoad;
                val.prototype.onLoad = function() {
                    win.__swSQShowResult = this;
                    sunwinLogEvent('SQ_SHOW_RESULT_INST_CACHED', {});
                    return typeof _origSQOL === 'function' ? _origSQOL.apply(this, arguments) : undefined;
                };
                // Hook showWinnerResults để biết khi game tự gọi (để sync timing)
                const _origSQWR = val.prototype.showWinnerResults;
                if (typeof _origSQWR === 'function') {
                    val.prototype.showWinnerResults = function(data) {
                        win.__swSQShowResult = this;
                        return _origSQWR.apply(this, arguments);
                    };
                }
            }
        }

        if (key === "DiceShaker3979" || (val && val.prototype && ('diceShaker' in val.prototype || modName && modName.includes("DiceShaker3979")))) {
            state.runtime.classes.DiceShaker3979 = { cls: val, proto: val.prototype, confidence: 90, sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "DiceShaker3979", sourceModule: modName });
        }

        if (key === "BTSoundManager" || (val && val.prototype &&
            (typeof val.prototype.chips === 'function' || typeof val.prototype.win === 'function') &&
            (typeof val.prototype.countDown === 'function'))) {
            state.runtime.classes.BTSoundManager = { cls: val, proto: val.prototype, confidence: 90, sourceModule: modName };
            sunwinLogEvent("CLASS_DISCOVERED", { className: "BTSoundManager", sourceModule: modName });
            try { sunwinApplyBTSoundManagerPatch(val); } catch(e) {}
        }

    }

    function sunwinHookSystemRegister(sys) {
        if (!sys || sys.__qa_hooked) return;
        sys.__qa_hooked = true;
        const origRegister = sys.register;

        sys.register = function (name, deps, declare) {
            let modName = null;
            let modDeps = [];
            let modDeclare = null;
            let isNamed = false;
            let isAnonWithDeps = false;

            if (typeof name === 'string') {
                isNamed = true;
                modName = name;
                modDeps = Array.isArray(deps) ? deps : [];
                modDeclare = typeof declare === 'function' ? declare : null;
            } else if (Array.isArray(name)) {
                isAnonWithDeps = true;
                modName = null;
                modDeps = name;
                modDeclare = typeof deps === 'function' ? deps : null;
            } else if (typeof name === 'function') {
                modName = null;
                modDeps = [];
                modDeclare = name;
            }

            sunwinLogEvent("MODULE_CAPTURE", { module: modName || "[Anonymous]", depsCount: modDeps.length });
            if (modName) {
                state.runtime.modules.set(modName, { name: modName, deps: modDeps });
            }

            if (typeof modDeclare === 'function') {
                const wrappedDeclare = function (_export, _context) {
                    const wrappedExport = function (key, val) {
                        if (typeof key === 'string') {
                            sunwinInspectExport(modName, key, val);
                        } else if (key && typeof key === 'object') {
                            for (const k of Object.keys(key)) {
                                sunwinInspectExport(modName, k, key[k]);
                            }
                        }
                        return _export.apply(this, arguments);
                    };

                    const declResult = modDeclare(wrappedExport, _context);
                    if (declResult && typeof declResult.execute === 'function') {
                        const origExecute = declResult.execute;
                        declResult.execute = function () {
                            const res = origExecute.apply(this, arguments);

                            if (modName && modName.includes("LobbyViewController") && state.runtime.classes.LobbyViewController) {
                                sunwinApplyLobbyPatch(state.runtime.classes.LobbyViewController.cls);
                            }
                            return res;
                        };
                    }
                    return declResult;
                };

                if (isNamed) {
                    return origRegister.call(this, modName, deps, wrappedDeclare);
                } else if (isAnonWithDeps) {
                    return origRegister.call(this, name, wrappedDeclare);
                } else {
                    return origRegister.call(this, wrappedDeclare);
                }
            }
            return origRegister.apply(this, arguments);
        };
        sunwinLogEvent("SYSTEMJS_HOOKED", { status: "Active" });
    }

    if (win.System) {
        sunwinHookSystemRegister(win.System);
    } else {
        let _sys = undefined;
        Object.defineProperty(win, 'System', {
            configurable: true,
            enumerable: true,
            get: function () {
                return _sys;
            },
            set: function (val) {
                _sys = val;
                sunwinHookSystemRegister(val);
            }
        });
    }

    function sunwinCheckCocosReady() {
        if (typeof document !== 'undefined' && (document.body || document.documentElement)) {
            if (!document.getElementById('sunwin-floating-toggle') || !document.getElementById('cocos-qa-panel')) {
                sunwinInjectUI();
            }
        }
        if (!state.runtime.cc) {
            if (typeof win.cc !== 'undefined' && win.cc.director) {
                state.runtime.cc = win.cc;
                state.runtime.cocosVersion = win.cc.ENGINE_VERSION || "3.6.3";
                sunwinLogEvent("COCOS_DETECTED", { version: state.runtime.cocosVersion });
                sunwinInstallUIOverwriteTracing(win.cc);
            }
        }
        if (state.runtime.cc && state.runtime.cc.director) {
            const scene = state.runtime.cc.director.getScene();
            if (scene) {
                if (state.runtime.currentScene !== scene.name) {
                    state.runtime.currentScene = scene.name;
                    sunwinLogEvent("SCENE_CHANGED", { scene: scene.name });
                    sunwinOnSceneLoaded();
                }
            }
        }
    }

    const cocosPollTimer = setInterval(sunwinCheckCocosReady, 300);

    function sunwinCrawlSceneGraph(rootNode, currentPath = "", collected = []) {
        if (!rootNode) return collected;
        const nodeName = rootNode.name || "unnamed";
        const path = currentPath ? `${currentPath}/${nodeName}` : nodeName;

        const info = {
            node: rootNode,
            name: nodeName,
            path: path,
            active: rootNode.active,
            labels: []
        };

        try {
            const comps = rootNode.components || (rootNode.getComponents ? rootNode.getComponents(state.runtime.cc.Component) : []);
            if (comps && comps.length) {
                for (let i = 0; i < comps.length; i++) {
                    const c = comps[i];
                    if (c && typeof c.string === 'string') {
                        info.labels.push({
                            comp: c,
                            string: c.string,
                            type: c.__classname__ || "cc.Label"
                        });
                    }
                }
            }
        } catch (e) {}

        collected.push(info);

        if (rootNode.children && rootNode.children.length) {
            for (let i = 0; i < rootNode.children.length; i++) {
                sunwinCrawlSceneGraph(rootNode.children[i], path, collected);
            }
        }
        return collected;
    }

    function sunwinFindUICandidates() {
        if (!state.runtime.cc || !state.runtime.cc.director) return { balanceCandidates: [], nameCandidates: [] };
        const scene = state.runtime.cc.director.getScene();
        if (!scene) return { balanceCandidates: [], nameCandidates: [] };

        const allNodes = sunwinCrawlSceneGraph(scene);
        const balanceCandidates = [];
        const nameCandidates = [];

        for (const item of allNodes) {
            if (!item.labels || item.labels.length === 0) continue;

            let bScore = 0;
            const bEvidence = [];
            const lowName = item.name.toLowerCase();
            if (item.name === "lb_tien") { bScore += 50; bEvidence.push("exact node name lb_tien"); }
            else if (lowName.includes("tien") || lowName.includes("money") || lowName.includes("gold") || lowName.includes("balance")) {
                bScore += 30; bEvidence.push(`name match: ${item.name}`);
            }

            for (const lbl of item.labels) {
                if (/^\d{1,3}(,\d{3})*(\s*đ)?$/.test(lbl.string.trim())) {
                    bScore += 30;
                    bEvidence.push(`formatted digits match: "${lbl.string}"`);
                }
                if (bScore >= 30) {
                    balanceCandidates.push({ node: item.node, path: item.path, labelComp: lbl.comp, string: lbl.string, score: bScore, evidence: bEvidence });
                }

                let nScore = 0;
                const nEvidence = [];
                if (item.name === "lb_name") { nScore += 50; nEvidence.push("exact node name lb_name"); }
                else if (lowName.includes("name") || lowName.includes("user") || lowName.includes("nick") || lowName.includes("profile")) {
                    nScore += 30; nEvidence.push(`name match: ${item.name}`);
                }
                if (state.real.name && lbl.string.includes(state.real.name)) {
                    nScore += 40; nEvidence.push(`matched real name "${state.real.name}"`);
                }
                if (lbl.string === state.visual.name) {
                    nScore += 40; nEvidence.push(`matched visual name "${state.visual.name}"`);
                }
                if (nScore >= 30) {
                    nameCandidates.push({ node: item.node, path: item.path, labelComp: lbl.comp, string: lbl.string, score: nScore, evidence: nEvidence });
                }
            }
        }

        balanceCandidates.sort((a, b) => b.score - a.score);
        nameCandidates.sort((a, b) => b.score - a.score);
        return { balanceCandidates, nameCandidates };
    }

    function sunwinInstallUIOverwriteTracing(cc) {
        if (!cc || !cc.Label || !cc.Label.prototype || cc.Label.prototype.__qa_write_traced) return;
        cc.Label.prototype.__qa_write_traced = true;

        const proto = cc.Label.prototype;
        const descriptor = Object.getOwnPropertyDescriptor(proto, 'string') ||
                           Object.getOwnPropertyDescriptor(Object.getPrototypeOf(proto), 'string');

        if (descriptor && descriptor.set) {
            const origSet = descriptor.set;
            descriptor.set = function (val) {
                const oldVal = this._string;
                const nodeName = this.node ? this.node.name : 'unnamed';

                const curSceneName = (state.runtime.cc?.director?.getScene()?.name || state.runtime.currentScene || '').toLowerCase();
                const isQilinActive = curSceneName.includes('qilin') || curSceneName.includes('shakedisk');

                if (state.visual.enabled && !isQilinActive && (nodeName === 'lb_tien' || nodeName === 'lb_name')) {
                    const isLobbyNode = !this.node || !this.node.scene ||
                                       (this.node.scene.name && this.node.scene.name.toLowerCase().includes('lobby')) ||
                                       (this.node.scene.name && this.node.scene.name.toLowerCase().includes('game')) ||
                                       (state.runtime.instances.LobbyViewController && (state.runtime.instances.LobbyViewController.lb_tien === this || state.runtime.instances.LobbyViewController.lb_name === this));

                    if (isLobbyNode) {
                        const isBalance = (nodeName === 'lb_tien');
                        const expectedVal = isBalance ? sunwinFormatBalance(state.visual.balance) : state.visual.name;

                        if (val !== expectedVal) {
                            const stack = (new Error().stack || '').split('\n').slice(2, 6).map(s => s.trim()).join(' <- ');
                            sunwinLogEvent("UI_VALUE_OVERWRITTEN", {
                                targetNode: nodeName,
                                oldValue: oldVal,
                                attemptedWrite: val,
                                visualOverrideEnforced: expectedVal,
                                trace: stack
                            });

                            if (isBalance) state.runtime.uiNodes.lb_tien = this.node;
                            else state.runtime.uiNodes.lb_name = this.node;

                            return origSet.call(this, expectedVal);
                        }
                    }
                }
                return origSet.call(this, val);
            };
            Object.defineProperty(proto, 'string', descriptor);
            sunwinLogEvent("UI_WRITE_TRACER_INSTALLED", { status: "Active" });
        }
    }

    function sunwinApplyLobbyPatch(LobbyViewControllerCls) {
        const proto = LobbyViewControllerCls.prototype;
        if (!proto || proto.__qa_patched) return;
        proto.__qa_patched = true;

        const origHandleRefreshMoney = proto.handleRefreshMoney;
        proto.handleRefreshMoney = function (money) {
            sunwinLogEvent("METHOD_CALLED", { method: "LobbyViewController.handleRefreshMoney", arg: money });

            if (Number.isFinite(money)) {
                state.real.balance = money;
                state.real.capturedAt = new Date().toISOString();
                sunwinUpdateRealStateUI();
            }

            let origResult;
            if (typeof origHandleRefreshMoney === 'function') {
                origResult = origHandleRefreshMoney.call(this, money);
            }

            if (state.visual.enabled) {
                const expectedStr = sunwinFormatBalance(state.visual.balance);
                if (this.lb_tien) {
                    this.lb_tien.string = expectedStr;
                    sunwinLogEvent("UI_VALUE_CHANGED", { target: "lb_tien", value: expectedStr });
                }
            }
            return origResult;
        };

        const origLoadUserInfo = proto.loadUserInfo;
        proto.loadUserInfo = function () {
            sunwinLogEvent("METHOD_CALLED", { method: "LobbyViewController.loadUserInfo" });

            if (typeof origLoadUserInfo === 'function') {
                origLoadUserInfo.apply(this, arguments);
            }

            if (this.lb_name && this.lb_name.string && this.lb_name.string !== state.visual.name) {
                state.real.name = this.lb_name.string;
            }
            if (this.lb_tien && this.lb_tien.string && this.lb_tien.string !== sunwinFormatBalance(state.visual.balance)) {
            }
            sunwinUpdateRealStateUI();

            if (state.visual.enabled) {
                if (this.lb_name) {
                    this.lb_name.string = state.visual.name;
                    sunwinLogEvent("UI_VALUE_CHANGED", { target: "lb_name", value: state.visual.name });
                }
                if (this.lb_tien) {
                    const expectedStr = sunwinFormatBalance(state.visual.balance);
                    this.lb_tien.string = expectedStr;
                    sunwinLogEvent("UI_VALUE_CHANGED", { target: "lb_tien", value: expectedStr });
                }
            }
        };

        const origOnLoad = proto.onLoad;
        proto.onLoad = function () {
            state.runtime.instances.LobbyViewController = this;
            sunwinLogEvent("LOBBY_INSTANCE_CAPTURED", { hasLbTien: !!this.lb_tien, hasLbName: !!this.lb_name });
            if (typeof origOnLoad === 'function') {
                origOnLoad.apply(this, arguments);
            }
            if (state.visual.enabled) {
                setTimeout(() => {
                    sunwinUpdateVisualUI();
                }, 100);
            }
        };

        sunwinLogEvent("PATCH_APPLIED", { target: "LobbyViewController", methods: ["handleRefreshMoney", "loadUserInfo", "onLoad"] });
    }

    function sunwinUpdateVisualUI() {
        if (!state.visual.enabled) return;
        const expectedBalanceStr = sunwinFormatBalance(state.visual.balance);
        let updatedBalance = false;
        let updatedName = false;

        if (state.runtime.classes.GameConfigManager?.cls) {
            state.runtime.classes.GameConfigManager.cls.gold = state.visual.balance;
            if (state.visual.name) {
                state.runtime.classes.GameConfigManager.cls.displayName = state.visual.name;
                state.runtime.classes.GameConfigManager.cls.username = state.visual.name;
            }
        }

        // Qilin scene: TUYỆT ĐỐI KHÔNG dùng sunwinFindUICandidates hay ghi uiNodes.lb_tien
        // (nếu quét sẽ match nhầm label tổng thắng / WinMoneyNotify rồi ghi đè thành tổng balance demo!).
        // Chỉ đồng bộ qua QilinUserInfoView.setUserBalance().
        const _curSc = state.runtime.cc?.director?.getScene()?.name || state.runtime.currentScene || '';
        const _isQilinSc = _curSc.toLowerCase().includes('qilin') || _curSc.toLowerCase().includes('shakedisk');
        if (_isQilinSc) {
            try {
                if (win.__swQL) {
                    win.__swQL._demoBalance = state.visual.balance;
                    win.__swQL.balance      = state.visual.balance;
                    if (win.__swQL.uiv && win.__swQL.uiv.isValid !== false && typeof win.__swQL.uiv.setUserBalance === 'function') {
                        win.__swQL.uiv.setUserBalance(state.visual.balance);
                    }
                }
            } catch(e) {}
            return;
        }

        // Volta scene: TUYỆT ĐỐI KHÔNG quét nhãn (sunwinFindUICandidates) — game tự ghi tên thật/số dư
        // trong top.refreshInfo nên bị ghi đè qua lại. Module Volta bọc refreshInfo và trả số dư x1k demo.
        if (_curSc.toLowerCase().includes('volta')) {
            try { if (win.__swVT && typeof win.__swVT.syncUI === 'function') win.__swVT.syncUI(); } catch(e) {}
            return;
        }

        const lvc = state.runtime.instances.LobbyViewController;
        if (lvc) {
            if (lvc.lb_tien) {
                if (lvc.lb_tien.string !== expectedBalanceStr) lvc.lb_tien.string = expectedBalanceStr;
                updatedBalance = true;
            }
            if (lvc.lb_name) {
                if (lvc.lb_name.string !== state.visual.name) lvc.lb_name.string = state.visual.name;
                updatedName = true;
            }
        }

        const pp = state.runtime.instances.ProfilesPopup;
        if (pp) {
            if (pp.lbl_username && pp.lbl_username.string !== state.visual.name) {
                pp.lbl_username.string = state.visual.name;
            }
            if (pp.lbl_money && pp.lbl_money.string !== expectedBalanceStr) {
                pp.lbl_money.string = expectedBalanceStr;
            }
        }

        if (!updatedBalance && state.runtime.uiNodes.lb_tien && state.runtime.uiNodes.lb_tien.isValid) {
            const lbl = state.runtime.uiNodes.lb_tien.getComponent(state.runtime.cc?.Label || "cc.Label");
            if (lbl) {
                if (lbl.string !== expectedBalanceStr) lbl.string = expectedBalanceStr;
                updatedBalance = true;
            }
        }
        if (!updatedName && state.runtime.uiNodes.lb_name && state.runtime.uiNodes.lb_name.isValid) {
            const lbl = state.runtime.uiNodes.lb_name.getComponent(state.runtime.cc?.Label || "cc.Label");
            if (lbl) {
                if (lbl.string !== state.visual.name) lbl.string = state.visual.name;
                updatedName = true;
            }
        }

        // R3979L scene (Sicbo/XocDia): KHÔNG dùng sunwinFindUICandidates —
        // scene có _accTimeDelayBettingBox (37s timer) và nhiều label số khác
        // sẽ bị match nhầm bởi regex. Dùng hook trực tiếp BTPlayerItem.updateMoney.
        const currentScene = state.runtime.cc?.director?.getScene()?.name || '';
        const isR3979Scene = currentScene === 'R3979L' || currentScene.includes('3979');

        // ── RongHo scene: update my_info.setMoney() ──────────────────────
        const isRHScene = currentScene === 'ronghoscene' || currentScene.toLowerCase().includes('rongho');
        if (isRHScene && window.__swRHState && window.__swRHState.ctrl) {
            try {
                const rhCtrl = window.__swRHState.ctrl;
                // my_info is a RongHoPlayerView comp — setMoney(amount) updates bottom-left UI
                if (rhCtrl.my_info && typeof rhCtrl.my_info.setMoney === 'function') {
                    rhCtrl.my_info.setMoney(state.visual.balance);
                    updatedBalance = true;
                }
                // NOTE: do NOT call updateDisplayName — it writes to lbl_userOnline (online count label)
                // Name on my_info is set by setUserInfo during joinTable, leave it alone
                // Also set _playerInfo[selfIdx].g so game logic reads correct balance
                if (Array.isArray(rhCtrl._playerInfo)) {
                    const selfP = rhCtrl._playerInfo.find(p => p && p.is_me);
                    if (selfP) { selfP.g = state.visual.balance; selfP.gold = state.visual.balance; }
                    else if (rhCtrl._playerInfo[0]) {
                        rhCtrl._playerInfo[0].g = state.visual.balance;
                        rhCtrl._playerInfo[0].gold = state.visual.balance;
                    }
                }
            } catch(e) {}
        }

        if (!updatedBalance || !updatedName) {
            if (isR3979Scene) {
                // Dùng cached node từ BTPlayerItem.updateMoney hook
                if (!updatedBalance && win.__swR3979MoneyLabel) {
                    try { win.__swR3979MoneyLabel.string = expectedBalanceStr; updatedBalance = true; } catch(e) {}
                }
                if (!updatedName && win.__swR3979NameLabel) {
                    try { win.__swR3979NameLabel.string = state.visual.name; updatedName = true; } catch(e) {}
                }
            } else {
                const { balanceCandidates, nameCandidates } = sunwinFindUICandidates();
                if (!updatedBalance && balanceCandidates.length > 0) {
                    balanceCandidates[0].labelComp.string = expectedBalanceStr;
                    state.runtime.uiNodes.lb_tien = balanceCandidates[0].node;
                    updatedBalance = true;
                }
                if (!updatedName && nameCandidates.length > 0) {
                    nameCandidates[0].labelComp.string = state.visual.name;
                    state.runtime.uiNodes.lb_name = nameCandidates[0].node;
                    updatedName = true;
                }
            }
        }
    }

    // ── Patch BTPlayerItem / PlayerItem3979 ─────────────────────────────
    // Dump xác nhận:
    //   MyPlayer path: /R3979L/Canvas/R3979/Game/PlayerManager/MyPlayer
    //   lblUserMoney  = Node "UserMoney"  (uuid Node.36307) — Label comp
    //   lblUserName   = Node "UserName"   (uuid Node.36306) — Label comp
    //   _currMoney    = số tiền hiển thị
    //   updateMoney(amount) — game gọi để cập nhật tiền
    //   updateInfos(data)   — game gọi để cập nhật tên/avatar
    // Chỉ hook MyPlayer (seat === 7 hoặc isMyPlayer), không hook OtherPlayer
    function sunwinApplyBTPlayerItemPatch(cls) {
        const proto = cls && cls.prototype;
        if (!proto || proto.__qa_btplayer_patched) return;
        proto.__qa_btplayer_patched = true;

        // Dump xác nhận chính xác (R3979L 2026-11-16):
        //   seat=7, _indexS=6 → MyPlayer (KHÔNG dùng !this.seat — falsy với seat=0)
        //   coinLabel = Comp.42060  → Label comp TRỰC TIẾP cho số tiền
        //   nickLabel = Comp.42059  → Label comp TRỰC TIẾP cho tên
        //   lblUserMoney = Node.36307 (UserMoney Node — phải getComponent)
        //   _accTimeUpdateWallet  → timer mỗi frame ghi coinLabel = tiền thật
        //   update()              → gọi _runUpdateWalletForOthers → gây nhảy về 0

        function _isMe(inst) {
            return inst._indexS === 6 || inst.seat === 7 ||
                   (inst.node && inst.node.name === 'MyPlayer');
        }

        function _getLbl(ref) {
            if (!ref) return null;
            if ('string' in ref || '_string' in ref) return ref;
            const cc = state.runtime.cc; if (!cc) return null;
            const nd = ref.node || ref;
            return (nd.getComponent && (
                nd.getComponent(cc.Label) ||
                nd.getComponent('cc.Label') ||
                nd.getComponent('Label')
            )) || null;
        }

        function _cacheAndWrite(inst) {
            // Ưu tiên coinLabel/nickLabel (Label comp trực tiếp — dump xác nhận)
            if (!win.__swR3979MoneyLabel) {
                win.__swR3979MoneyLabel = inst.coinLabel || _getLbl(inst.lblUserMoney) || null;
            }
            if (!win.__swR3979NameLabel) {
                win.__swR3979NameLabel = inst.nickLabel || _getLbl(inst.lblUserName) || null;
            }
            if (!state.visual.enabled) return;
            try {
                if (win.__swR3979MoneyLabel) win.__swR3979MoneyLabel.string = sunwinFormatBalance(state.visual.balance);
                if (win.__swR3979NameLabel)  win.__swR3979NameLabel.string  = state.visual.name;
                inst._currMoney = state.visual.balance;
            } catch(e) {}
        }

        // ── Hook _runUpdateWalletForOthers — NGUỒN GỐC nhảy tiền ────────
        // Đây là hàm thực sự ghi coinLabel từ _currMoney theo timer _accTimeUpdateWallet
        // Nằm trong update() → timer mỗi ~0.2s → ghi coinLabel = tiền thật → nhảy về 0
        // Fix: block hàm này hoàn toàn khi là MyPlayer + demo enabled
        if (typeof proto._runUpdateWalletForOthers === 'function') {
            const origRunWallet = proto._runUpdateWalletForOthers;
            proto._runUpdateWalletForOthers = function() {
                if (_isMe(this) && state.visual.enabled) {
                    // Block — không để nó ghi coinLabel = tiền thật
                    // Ghi lại demo balance thay thế
                    if (win.__swR3979MoneyLabel) {
                        try { win.__swR3979MoneyLabel.string = sunwinFormatBalance(state.visual.balance); } catch(e) {}
                    }
                    this._currMoney = state.visual.balance;
                    this._accTimeUpdateWallet = 0; // reset timer để next frame check lại
                    return;
                }
                return origRunWallet.apply(this, arguments);
            };
        }

        // ── Hook update() — backup phòng ngừa ────────────────────────────
        // Phòng trường hợp _runUpdateWalletForOthers được gọi inline trong update
        const origUpdate = proto.update;
        if (typeof origUpdate === 'function') {
            proto.update = function(dt) {
                if (_isMe(this) && state.visual.enabled) {
                    _cacheAndWrite(this);
                    // Set _accTimeUpdateWallet = 0 để nó không tích lũy → không fire
                    this._accTimeUpdateWallet = 0;
                    const r = origUpdate.apply(this, arguments);
                    // Ghi lại SAU orig để override bất kỳ ghi nào bên trong
                    try {
                        if (win.__swR3979MoneyLabel) win.__swR3979MoneyLabel.string = sunwinFormatBalance(state.visual.balance);
                        if (win.__swR3979NameLabel)  win.__swR3979NameLabel.string  = state.visual.name;
                        this._currMoney = state.visual.balance;
                        this._accTimeUpdateWallet = 0; // reset lại sau orig
                    } catch(e) {}
                    return r;
                }
                return origUpdate.apply(this, arguments);
            };
        }

        // ── Hook updateMoney — server gửi balance mới ────────────────────
        const origUpdateMoney = proto.updateMoney;
        proto.updateMoney = function(amount) {
            if (_isMe(this)) {
                if (Number.isFinite(amount)) state.real.balance = amount;
                _cacheAndWrite(this);
                if (state.visual.enabled) return; // block gọi gốc
            }
            return typeof origUpdateMoney === 'function' ? origUpdateMoney.apply(this, arguments) : undefined;
        };

        // ── Hook updateInfos — server gửi thông tin user ─────────────────
        const origUpdateInfos = proto.updateInfos;
        proto.updateInfos = function(data) {
            if (_isMe(this)) {
                if (!win.__swR3979NameLabel) win.__swR3979NameLabel = this.nickLabel || _getLbl(this.lblUserName) || null;
                if (data && data.nickname) state.real.name = data.nickname;
            }
            const res = typeof origUpdateInfos === 'function' ? origUpdateInfos.apply(this, arguments) : undefined;
            if (_isMe(this) && state.visual.enabled && win.__swR3979NameLabel) {
                try { win.__swR3979NameLabel.string = state.visual.name; } catch(e) {}
            }
            return res;
        };

        // ── Hook onLoad — cache ngay khi node load ────────────────────────
        const origOnLoad = proto.onLoad;
        if (typeof origOnLoad === 'function' && !proto.__qa_btplayer_ol) {
            proto.__qa_btplayer_ol = true;
            proto.onLoad = function() {
                const res = origOnLoad.apply(this, arguments);
                if (_isMe(this)) {
                    win.__swMyPlayer3979 = this;
                    _cacheAndWrite(this);
                    sunwinLogEvent('R3979_PLAYER_ONLOAD', { money: !!win.__swR3979MoneyLabel, name: !!win.__swR3979NameLabel });
                }
                return res;
            };
        }

        // ── Hook BTPlayerManager.updateMyWallet — cũng ghi balance ───────
        try {
            const BTPMCls = state.runtime.classes.BTPlayerManager?.cls || win.BTPlayerManager;
            const BTPMProto = BTPMCls && BTPMCls.prototype;
            if (BTPMProto && !BTPMProto.__qa_btpm_mw_patched) {
                BTPMProto.__qa_btpm_mw_patched = true;
                const origUMW = BTPMProto.updateMyWallet;
                if (typeof origUMW === 'function') {
                    BTPMProto.updateMyWallet = function(amount) {
                        if (Number.isFinite(amount)) state.real.balance = amount;
                        if (state.visual.enabled) {
                            if (win.__swR3979MoneyLabel) {
                                try { win.__swR3979MoneyLabel.string = sunwinFormatBalance(state.visual.balance); } catch(e) {}
                            }
                            return; // block
                        }
                        return typeof origUMW === 'function' ? origUMW.apply(this, arguments) : undefined;
                    };
                }
            }
        } catch(e) {}

        sunwinLogEvent('PATCH_APPLIED', { target: 'BTPlayerItem/PlayerItem3979', methods: ['update','updateMoney','updateInfos','onLoad','BTPlayerManager.updateMyWallet'] });
    }

    // ── Patch BTSoundManager — đúng sound manager của R3979L scene ──────
    // Dump xác nhận: BTSoundManager.getInstance() là singleton
    //   .chips()     = tiếng đặt chip (bet sound)
    //   .win()       = tiếng thắng cược
    //   .countDown() = đếm ngược
    //   .countDownEnd() = kết thúc đếm ngược
    function sunwinApplyBTSoundManagerPatch(cls) {
        if (!cls || cls.__qa_btsm_patched) return;
        cls.__qa_btsm_patched = true;

        const origOnLoad = cls.prototype && cls.prototype.onLoad;
        if (cls.prototype && cls.prototype.onLoad) {
            cls.prototype.onLoad = function() {
                win.__swBTSM = this; // Cache instance ngay khi load
                sunwinLogEvent('BTSM_CACHED', { hasBTSM: true });
                return typeof origOnLoad === 'function' ? origOnLoad.apply(this, arguments) : undefined;
            };
        }
        // Thử lấy instance ngay nếu đã có
        try {
            if (typeof cls.getInstance === 'function') {
                const inst = cls.getInstance();
                if (inst) win.__swBTSM = inst;
            } else if (cls._instance) {
                win.__swBTSM = cls._instance;
            }
        } catch(e) {}
    }

    function sunwinApplyGamePlayManagerPatch(GamePlayManagerCls) {
        const proto = GamePlayManagerCls.prototype;
        if (!proto || proto.__qa_patched) return;
        proto.__qa_patched = true;

        const origSendRoomBet = proto.sendRoomBet;
        proto.sendRoomBet = function (eid, betValue) {
            sunwinLogEvent("BET_HANDLER_CALLED", { method: "GamePlayManager.sendRoomBet", eid, betValue, qaEnabled: state.visual.enabled });
            if (state.visual.enabled) {
                return sunwinExecuteLocalMockBet({
                    source: "sendRoomBet",
                    gameId: eid || "ROOM_BET",
                    betAmount: Number(betValue) || 100000
                });
            }
            return origSendRoomBet.apply(this, arguments);
        };

        const origSendQuickPlayWithBet = proto.sendQuickPlayWithBet;
        proto.sendQuickPlayWithBet = function (gid, betAmount, mu) {
            sunwinLogEvent("BET_HANDLER_CALLED", { method: "GamePlayManager.sendQuickPlayWithBet", gid, betAmount, mu, qaEnabled: state.visual.enabled });
            if (state.visual.enabled) {
                return sunwinExecuteLocalMockBet({
                    source: "sendQuickPlayWithBet",
                    gameId: gid || "QUICK_PLAY",
                    betAmount: Number(betAmount) || 100000
                });
            }
            return origSendQuickPlayWithBet.apply(this, arguments);
        };

        sunwinLogEvent("PATCH_APPLIED", { target: "GamePlayManager", methods: ["sendRoomBet", "sendQuickPlayWithBet"] });
    }

    function sunwinApplyGameNetworkHandlerPatch(gnh) {
        if (!gnh || gnh.__qa_patched) return;
        gnh.__qa_patched = true;
        const origSend = gnh.send;
        gnh.send = function (msg) {
            if (state.visual.enabled && sunwinIsBettingPayload(msg)) {
                state.networkTrace.blockedBets++;
                state.networkTrace.lastBlockedBet = msg;
                sunwinLogEvent("TRANSACTION_BOUNDARY_BLOCKED", {
                    target: "GameNetworkHandler.send",
                    reason: "QA Simulation Mode Active. Real WebSocket betting packet prevented.",
                    payloadPreview: JSON.stringify(msg).substring(0, 100)
                });
                return;
            }
            return origSend.apply(this, arguments);
        };
        sunwinLogEvent("PATCH_APPLIED", { target: "GameNetworkHandler", method: "send (boundary guard)" });
    }

    function sunwinApplyCommandManagerPatch(CommandManagerCls) {
        const proto = CommandManagerCls.prototype;
        if (!proto || proto.__qa_patched) return;
        proto.__qa_patched = true;
        const origExecuteCommand = proto.executeCommand;
        proto.executeCommand = function (cmdPayload, options) {
            if (state.visual.enabled && sunwinIsBettingPayload(cmdPayload)) {
                state.networkTrace.blockedBets++;
                state.networkTrace.lastBlockedBet = cmdPayload;
                sunwinLogEvent("TRANSACTION_BOUNDARY_BLOCKED", {
                    target: "CommandManager.executeCommand",
                    reason: "QA Simulation Mode Active. Real betting command prevented.",
                    payloadPreview: JSON.stringify(cmdPayload).substring(0, 100)
                });
                return "QA_MOCK_COMMAND_BLOCKED";
            }
            return origExecuteCommand.apply(this, arguments);
        };
        sunwinLogEvent("PATCH_APPLIED", { target: "CommandManager", method: "executeCommand (boundary guard)" });
    }

    function sunwinIsBettingPayload(payload) {
        if (!payload) return false;
        const str = JSON.stringify(payload);
        return str.includes("SELF_BET") || str.includes("QUICK_PLAY_WITH_BET") || str.includes("sendRoomBet") || str.includes('"cmd":20') || str.includes('"cmd":21');
    }

    function sunwinExecuteLocalMockBet({ source, gameId, betAmount }) {
        sunwinLogEvent("LOCAL_BET_STARTED", { source, gameId, betAmount, startBalance: state.visual.balance });

        if (state.visual.balance < betAmount) {
            sunwinLogEvent("LOCAL_BET_FAILED", { reason: "Insufficient visual balance", balance: state.visual.balance, betAmount });
            sunwinShowToast("Số dư giả lập không đủ!", "error");
            return { success: false, reason: "INSUFFICIENT_BALANCE" };
        }

        state.visual.balance -= betAmount;

        let mode = state.config.resultMode;
        if (mode === "RANDOM") {
            const rand = Math.random();
            mode = rand < 0.45 ? "WIN" : (rand < 0.90 ? "LOSE" : "DRAW");
        }

        let winAmount = 0;
        let netProfit = 0;
        let statusText = "LOSE";

        if (mode === "WIN") {
            winAmount = Math.round(betAmount * 2);
            netProfit = winAmount - betAmount;
            statusText = "WIN";
        } else if (mode === "DRAW") {
            winAmount = betAmount;
            netProfit = 0;
            statusText = "DRAW";
        } else {
            winAmount = 0;
            netProfit = -betAmount;
            statusText = "LOSE";
        }

        state.visual.balance += winAmount;
        sunwinSaveConfig();

        const betRecord = {
            id: Date.now().toString(36).toUpperCase(),
            timestamp: new Date().toLocaleTimeString(),
            game: String(gameId),
            betAmount: betAmount,
            winAmount: winAmount,
            netProfit: netProfit,
            status: statusText,
            newBalance: state.visual.balance
        };
        state.visual.virtualBets.unshift(betRecord);
        if (state.visual.virtualBets.length > 50) state.visual.virtualBets.pop();

        sunwinLogEvent("LOCAL_RESULT_CREATED", betRecord);

        sunwinUpdateVisualUI();
        sunwinUpdateBetHistoryUI();
        sunwinShowToast(`Cược: ${sunwinFormatBalance(betAmount)}đ | Kết quả: ${statusText} (${netProfit >= 0 ? '+' : ''}${sunwinFormatBalance(netProfit)}đ)`, statusText === "WIN" ? "success" : (statusText === "LOSE" ? "warning" : "info"));

        return {
            success: true,
            winAmount,
            netProfit,
            newBalance: state.visual.balance,
            status: statusText
        };
    }

    function sunwinApplyMiniGameNetworkHandlerPatch(handler) {
        if (!handler || handler.__qa_mnh_patched) return;
        handler.__qa_mnh_patched = true;
        const origSend = handler.send;
        handler.send = function (packet) {
            if (state.visual.enabled && Array.isArray(packet)) {
                if (packet[1] === "MiniGame" && packet[2] === "taixiuPlugin" && packet[3] && packet[3].cmd === 1000) {
                    const betPayload = packet[3];
                    state.networkTrace.blockedTaiXiuBets = (state.networkTrace.blockedTaiXiuBets || 0) + 1;
                    state.networkTrace.taiXiuBlocked = (state.networkTrace.taiXiuBlocked || 0) + 1;
                    state.networkTrace.totalBlocked = (state.networkTrace.totalBlocked || 0) + 1;
                    state.networkTrace.blockedBets = (state.networkTrace.blockedBets || 0) + 1;
                    state.networkTrace.transactionsIntercepted = (state.networkTrace.transactionsIntercepted || 0) + 1;
                    state.networkTrace.transactionsMocked = (state.networkTrace.transactionsMocked || 0) + 1;
                    state.networkTrace.lastBlockedTaiXiuBet = betPayload;
                    sunwinLogEvent("TAIXIU_BET_INTERCEPTED", {
                        session: betPayload.sid,
                        eid: betPayload.eid,
                        amount: betPayload.b,
                        aid: betPayload.aid,
                        networkBlocked: true
                    });

                    sunwinHandleLocalTaiXiuBet(betPayload);
                    return;
                }
            }
            return origSend.apply(this, arguments);
        };
        sunwinLogEvent("PATCH_APPLIED", { target: "MiniGameNetworkHandler", method: "send (Tài Xỉu boundary guard)" });
    }

    function sunwinHandleLocalTaiXiuBet(payload) {
        const amount = Number(payload.b);
        const eid = Number(payload.eid);
        const aid = Number(payload.aid) || 1;
        const sid = payload.sid;

        const txCls = state.runtime.classes.TaiXiuGameView ? state.runtime.classes.TaiXiuGameView.cls : null;
        const txInstance = txCls && typeof txCls.getInstance === 'function' ? txCls.getInstance() : (txCls && txCls.instance ? txCls.instance : null);

        function sunwinShowGameTaiXiuNoti(msg) {
            if (txInstance && typeof txInstance.showNoti === 'function') {
                txInstance.showNoti(msg);
            } else {
                const notiCls = state.runtime.classes.NotiView?.cls;
                const noti = notiCls?.getInstance?.();
                if (noti && typeof noti.showMessage === 'function') {
                    noti.showMessage(msg, txInstance?.main, 100);
                } else {
                    sunwinShowToast(msg, "warning");
                }
            }
        }

        const effectiveSid = (txInstance && txInstance._sessionID) ? String(txInstance._sessionID) : (payload.sid ? String(payload.sid) : null);
        if (!effectiveSid) {
            sunwinLogEvent("TAIXIU_BET_REJECTED", { reason: "No active real round session", sid: null });
            sunwinShowGameTaiXiuNoti("Không tìm thấy phiên Tài Xỉu thật đang hoạt động!");
            return { success: false, reason: "NO_ACTIVE_REAL_SESSION" };
        }

        if (!Number.isFinite(amount) || amount <= 0) {
            sunwinLogEvent("TAIXIU_BET_REJECTED", { reason: "Invalid bet amount", amount });
            sunwinShowGameTaiXiuNoti("Vui lòng nhập tiền đặt!");
            return { success: false, reason: "INVALID_AMOUNT" };
        }

        if (state.visual.balance < amount) {
            sunwinLogEvent("TAIXIU_BET_REJECTED", { reason: "Insufficient visual QA balance", balance: state.visual.balance, amount });
            sunwinShowGameTaiXiuNoti("Số dư của bạn không khả dụng để đặt cược");
            return { success: false, reason: "INSUFFICIENT_BALANCE" };
        }

        if (eid !== 1 && eid !== 2) {
            sunwinLogEvent("TAIXIU_BET_REJECTED", { reason: "Invalid side eid", eid });
            sunwinShowGameTaiXiuNoti("Cửa đặt không hợp lệ!");
            return { success: false, reason: "INVALID_EID" };
        }

        if (txInstance) {
            if (txInstance._playing === false) {
                sunwinLogEvent("TAIXIU_BET_REJECTED", { reason: "Round not in betting phase", playing: false });
                sunwinShowGameTaiXiuNoti("Phiên mới chưa bắt đầu!");
                return { success: false, reason: "NOT_PLAYING" };
            }
            if (txInstance._sessionID && sid && String(txInstance._sessionID) !== String(sid)) {
                sunwinLogEvent("TAIXIU_BET_REJECTED", { reason: "Session ID mismatch", currentSession: txInstance._sessionID, betSession: sid });
                sunwinShowGameTaiXiuNoti("Phiên cược đã hết hạn!");
                return { success: false, reason: "SESSION_MISMATCH" };
            }
        }

        let prevStake = 0;
        if (Array.isArray(state.visual.activeQABets)) {
            state.visual.activeQABets.forEach(b => {
                if (b && b.status === "pending" && String(b.sessionID) === String(effectiveSid) && b.eid === eid) {
                    prevStake += (Number(b.amount) || 0);
                }
            });
        }
        if (prevStake === 0 && state.visual.taiXiuBet && String(state.visual.taiXiuBet.sessionID) === String(effectiveSid) && state.visual.taiXiuBet.eid === eid && state.visual.taiXiuBet.active) {
            prevStake = Number(state.visual.taiXiuBet.stake) || 0;
        }
        const accumulatedStake = prevStake + amount;

        state.visual.balance -= amount;
        sunwinSaveConfig();
        sunwinUpdateVisualUI();
        sunwinPlayBetSound();

        const betRecord = {
            id: Date.now().toString(36).toUpperCase(),
            sessionID: effectiveSid,
            aid: aid,
            eid: eid,
            sideName: eid === 1 ? "Tài" : "Xỉu",
            amount: amount,
            stake: accumulatedStake,
            status: "pending",
            active: true,
            timestamp: new Date().toLocaleTimeString(),
            rawTime: Date.now()
        };
        state.visual.taiXiuBet = {
            sessionID: effectiveSid,
            eid: eid,
            aid: aid,
            stake: accumulatedStake,
            timestamp: betRecord.timestamp,
            active: true
        };
        if (!Array.isArray(state.visual.activeQABets)) {
            state.visual.activeQABets = [];
        }
        state.visual.activeQABets.push(betRecord);

        if (!Array.isArray(state.visual.taiXiuHistory)) {
            state.visual.taiXiuHistory = [];
        }
        const existingTxIdx = state.visual.taiXiuHistory.findIndex(h => String(h.sid) === String(effectiveSid) && h.eid === eid);
        if (existingTxIdx >= 0) {
            state.visual.taiXiuHistory[existingTxIdx].b = accumulatedStake;
            state.visual.taiXiuHistory[existingTxIdx].crt = betRecord.rawTime || Date.now();
        } else {
            state.visual.taiXiuHistory.unshift({
                sid: effectiveSid,
                d1: 0,
                d2: 0,
                d3: 0,
                eid: eid,
                b: accumulatedStake,
                rf: 0,
                po: 0,
                status: "pending",
                crt: betRecord.rawTime || Date.now()
            });
            if (state.visual.taiXiuHistory.length > 100) state.visual.taiXiuHistory.pop();
        }
        sunwinSaveConfig();

        sunwinLogEvent("TAIXIU_BET_ACCEPTED", {
            sessionID: betRecord.sessionID,
            eid: betRecord.eid,
            amount: betRecord.amount,
            accumulatedStake: accumulatedStake,
            remainingVisualBalance: state.visual.balance
        });

        if (txInstance && typeof txInstance.updateThisPlayerBetting === 'function') {
            try {
                let currentTotal = 0;
                let currentUserCount = 0;

                if (Array.isArray(txInstance._infos) && txInstance._infos.length > 0) {
                    const info = txInstance._infos.find(i => i && i.aid === aid) || txInstance._infos[0];
                    if (info) {
                        if (eid === 1) {
                            currentTotal = (info.totalTaiBeting || 0);
                            currentUserCount = (info.totalTaiUser || 0);
                        } else {
                            currentTotal = (info.totalXiuBeting || 0);
                            currentUserCount = (info.totalXiuUser || 0);
                        }
                    }
                }

                const newTotalUser = (prevStake > 0) ? currentUserCount : (currentUserCount + 1);

                txInstance.updateThisPlayerBetting(
                    aid,
                    eid,
                    accumulatedStake,
                    currentTotal + amount,
                    newTotalUser,
                    0,
                    true
                );

                txInstance._inputingMoney = 0;
                if (txInstance.txt_bet_tai_amount) txInstance.txt_bet_tai_amount.string = "0";
                if (txInstance.txt_bet_xiu_amount) txInstance.txt_bet_xiu_amount.string = "0";
                if (typeof txInstance.showBetPanel === 'function') txInstance.showBetPanel(false);
                sunwinLogEvent("NATIVE_UI_BET_CONFIRMED", {
                    aid,
                    eid,
                    newPlayerBet: accumulatedStake,
                    newTableTotal: currentTotal + amount
                });
            } catch (err) {}
        } else {
            sunwinShowToast(`[QA] Đã đặt cược ${sunwinFormatBalance(amount)}đ vào ${betRecord.sideName}!`, "success");
        }

        return { success: true, betRecord };
    }

    function sunwinApplyGameConfigManagerPatch(gcmCls) {
        if (!gcmCls || gcmCls.__qa_gcm_patched) return;
        gcmCls.__qa_gcm_patched = true;

        let _realGold = gcmCls.gold || 0;
        try {
            Object.defineProperty(gcmCls, "gold", {
                configurable: true,
                enumerable: true,
                get() {
                    if (state.visual.enabled) {
                        return state.visual.balance;
                    }
                    return _realGold;
                },
                set(val) {
                    _realGold = Number(val) || 0;
                }
            });
            sunwinLogEvent("PATCH_APPLIED", { target: "GameConfigManager", property: "gold (QA balance getter/setter)" });
        } catch (e) {}
    }

    function sunwinApplyTaiXiuGameViewPatch(viewCls) {
        const proto = viewCls.prototype;
        if (!proto || proto.__qa_tx_patched) return;
        proto.__qa_tx_patched = true;

        const origShowResult = proto.showResult;
        proto.showResult = function (d1, d2, d3, animate, force) {
            const viewInstance = this;
            const currentSession = viewInstance._sessionID;

            const diceSum = Number(d1) + Number(d2) + Number(d3);
            const isTai = diceSum > 10;
            const winnerSide = isTai ? 1 : 2;
            const winnerName = isTai ? "TAI" : "XIU";

            sunwinLogEvent("TAIXIU_REAL_RESULT_OBSERVED", {
                sessionID: currentSession,
                dice: [d1, d2, d3],
                sum: diceSum,
                winner: winnerName
            });

            if (state.visual.enabled && Array.isArray(state.visual.activeQABets) && state.visual.activeQABets.length > 0) {
                const matchingBets = [];
                const remainingBets = [];

                state.visual.activeQABets.forEach(b => {
                    if (b.status === "pending") {
                        if (b.sessionID && currentSession && String(b.sessionID) === String(currentSession)) {
                            matchingBets.push(b);
                        } else {
                            sunwinLogEvent("RESULT_SESSION_MISMATCH", {
                                betSession: b.sessionID,
                                resultSession: currentSession
                            });
                            remainingBets.push(b);
                        }
                    } else {
                        remainingBets.push(b);
                    }
                });

                let totalWonAmount = 0;
                const multiplier = state.config.winMultiplier || 1.98;

                const sideGroups = {};
                matchingBets.forEach(bet => {
                    const sideKey = bet.eid;
                    if (!sideGroups[sideKey]) {
                        sideGroups[sideKey] = {
                            eid: bet.eid,
                            aid: bet.aid,
                            sessionID: currentSession || bet.sessionID,
                            totalStake: 0,
                            bets: [],
                            rawTime: bet.rawTime || Date.now(),
                            timestamp: bet.timestamp || new Date().toLocaleTimeString()
                        };
                    }
                    sideGroups[sideKey].totalStake += (Number(bet.amount) || 0);
                    sideGroups[sideKey].bets.push(bet);
                });

                for (const sideKey in sideGroups) {
                    const group = sideGroups[sideKey];
                    const isWin = group.eid === winnerSide;
                    const totalStake = group.totalStake;
                    let grossWin = 0;
                    let netProfit = -totalStake;
                    if (isWin) {
                        grossWin = Math.round(totalStake * multiplier);
                        netProfit = grossWin - totalStake;
                        totalWonAmount += grossWin;
                    }
                    group.bets.forEach(b => {
                        b.status = isWin ? "won" : "lost";
                    });

                    sunwinLogEvent("TAIXIU_BET_SETTLED", {
                        session: group.sessionID,
                        dice: [d1, d2, d3],
                        winner: winnerName,
                        stake: totalStake,
                        grossWin: grossWin,
                        netProfit: netProfit,
                        status: isWin ? "won" : "lost"
                    });

                    const historyRecord = {
                        sid: group.sessionID,
                        d1: d1,
                        d2: d2,
                        d3: d3,
                        eid: group.eid,
                        b: totalStake,
                        rf: 0,
                        po: grossWin,
                        status: isWin ? "won" : "lost",
                        crt: group.rawTime || Date.now()
                    };
                    if (!Array.isArray(state.visual.taiXiuHistory)) state.visual.taiXiuHistory = [];
                    const existingHistIdx = state.visual.taiXiuHistory.findIndex(h => String(h.sid) === String(group.sessionID) && h.eid === group.eid);
                    if (existingHistIdx >= 0) {
                        state.visual.taiXiuHistory[existingHistIdx].d1 = d1;
                        state.visual.taiXiuHistory[existingHistIdx].d2 = d2;
                        state.visual.taiXiuHistory[existingHistIdx].d3 = d3;
                        state.visual.taiXiuHistory[existingHistIdx].b = totalStake;
                        state.visual.taiXiuHistory[existingHistIdx].po = grossWin;
                        state.visual.taiXiuHistory[existingHistIdx].status = isWin ? "won" : "lost";
                        state.visual.taiXiuHistory[existingHistIdx].rf = 0;
                    } else {
                        state.visual.taiXiuHistory.unshift(historyRecord);
                    }
                    if (state.visual.taiXiuHistory.length > 100) state.visual.taiXiuHistory.pop();

                    const genericBetRecord = {
                        id: group.bets[0]?.id || Date.now().toString(36).toUpperCase(),
                        timestamp: group.timestamp,
                        game: `Tài Xỉu (#${group.sessionID})`,
                        betAmount: totalStake,
                        winAmount: grossWin,
                        netProfit: netProfit,
                        status: isWin ? "WIN" : "LOSE",
                        newBalance: state.visual.balance + totalWonAmount
                    };
                    state.visual.virtualBets.unshift(genericBetRecord);
                    if (state.visual.virtualBets.length > 50) state.visual.virtualBets.pop();
                }

                sunwinSaveConfig();

                state.visual.activeQABets = state.visual.activeQABets.filter(b => b.status === "pending");

                if (totalWonAmount > 0) {
                    viewInstance.win_amount = (viewInstance.win_amount || 0) + totalWonAmount;
                    viewInstance._pendingTaiXiuWin = (viewInstance._pendingTaiXiuWin || 0) + totalWonAmount;
                } else {
                    viewInstance.win_amount = 0;
                    viewInstance._pendingTaiXiuWin = 0;
                }

                const safetyMs = (() => {
                    try {
                        const payT = viewInstance.timeForPaying;
                        if (typeof payT === 'number' && payT > 0) return (payT + 4) * 1000;
                    } catch (e) {}
                    return 14000;
                })();
                setTimeout(() => {
                    if (viewInstance._pendingTaiXiuWin > 0) {
                        const winVal = viewInstance._pendingTaiXiuWin;
                        viewInstance._pendingTaiXiuWin = 0;
                        state.visual.balance += winVal;
                        sunwinSaveConfig();
                        sunwinUpdateVisualUI();
                        sunwinLogEvent("TAIXIU_SAFETY_WIN_CREDITED", { amount: winVal, balance: state.visual.balance });
                    }
                    if (state.visual.taiXiuBet && String(state.visual.taiXiuBet.sessionID) === String(currentSession)) {
                        state.visual.taiXiuBet = null;
                    }
                }, safetyMs);

                sunwinUpdateBetHistoryUI();
            }

            return origShowResult.apply(this, arguments);
        };

        const origUpdateResultMoney = proto.updateResultMoney;
        if (typeof origUpdateResultMoney === 'function') {
            proto.updateResultMoney = function () {
                this.__qa_in_updateResultMoney = true;
                let ret;
                try {
                    ret = origUpdateResultMoney.apply(this, arguments);
                } finally {
                    this.__qa_in_updateResultMoney = false;
                }

                if (!state.visual.enabled) return ret;

                try {
                    if (this._pendingTaiXiuWin > 0) {
                        this.win_amount = this._pendingTaiXiuWin;
                    }

                    const currentSession = this._sessionID;
                    let activeTaiBet = 0;
                    let activeXiuBet = 0;
                    let myAid = this._aid || 1;

                    if (Array.isArray(state.visual.activeQABets)) {
                        state.visual.activeQABets.forEach(b => {
                            if (b && (!b.sessionID || !currentSession || String(b.sessionID) === String(currentSession))) {
                                if (b.aid) myAid = b.aid;
                                if (b.eid === 1) activeTaiBet += (Number(b.amount) || 0);
                                else if (b.eid === 2) activeXiuBet += (Number(b.amount) || 0);
                            }
                        });
                    }
                    if (activeTaiBet === 0 && activeXiuBet === 0 && state.visual.taiXiuBet && state.visual.taiXiuBet.active) {
                        if (!state.visual.taiXiuBet.sessionID || String(state.visual.taiXiuBet.sessionID) === String(currentSession)) {
                            myAid = state.visual.taiXiuBet.aid || myAid;
                            if (state.visual.taiXiuBet.eid === 1) {
                                activeTaiBet = state.visual.taiXiuBet.stake || 0;
                            } else {
                                activeXiuBet = state.visual.taiXiuBet.stake || 0;
                            }
                        }
                    }

                    const StringUtils = state.runtime.classes.StringUtils?.cls || window.StringUtils;
                    const fmt = (StringUtils && typeof StringUtils.formatNumber === 'function') ?
                        StringUtils.formatNumber : (num) => (Number(num) || 0).toLocaleString();

                    if (activeTaiBet > 0 && this.txt_bet_tai_current_amount) {
                        if (this.txt_bet_tai_current_amount.node && this.txt_bet_tai_current_amount.node.parent) {
                            this.txt_bet_tai_current_amount.node.parent.active = true;
                        }
                        this.txt_bet_tai_current_amount.string = fmt(activeTaiBet);
                    }
                    if (activeXiuBet > 0 && this.txt_bet_xiu_current_amount) {
                        if (this.txt_bet_xiu_current_amount.node && this.txt_bet_xiu_current_amount.node.parent) {
                            this.txt_bet_xiu_current_amount.node.parent.active = true;
                        }
                        this.txt_bet_xiu_current_amount.string = fmt(activeXiuBet);
                    }
                    if (Array.isArray(this._infos)) {
                        const info = this._infos.find(it => it && it.aid === myAid) || this._infos[0];
                        if (info) {
                            if (activeTaiBet > 0) info.thisPlayerTaiBet = activeTaiBet;
                            if (activeXiuBet > 0) info.thisPlayerXiuBet = activeXiuBet;
                        }
                    }
                    if (typeof this.updateLabels === 'function') {
                        this.updateLabels();
                    }
                } catch (e) {}
                return ret;
            };
        }

        const origShowResultText = proto.showResultText;
        if (typeof origShowResultText === 'function') {
            proto.showResultText = function (amount) {
                if (this.__qa_in_updateResultMoney) {
                    return origShowResultText.apply(this, arguments);
                }

                let renderAmount = amount;
                if ((!renderAmount || renderAmount <= 0) && this._pendingTaiXiuWin > 0) {
                    renderAmount = this._pendingTaiXiuWin;
                }

                if (renderAmount > 0) {
                    try {
                        // Cache instance để sunwinGetTaiXiuClip() dùng được
                        win.__swTaiXiuInst = this;
                        // Lấy win_sfx ("win_sfx", loaded=true) từ instance này
                        // Dùng sunwinCallPlaySfx — gọi playSfx trước, không gọi thẳng playAdditionalSfx
                        const winClip = this.win_sfx || null;
                        const sm = sunwinGetSM();
                        if (winClip && sm) {
                            sunwinCallPlaySfx(sm, winClip);
                        }
                    } catch (e) {}
                }

                const ret = origShowResultText.call(this, renderAmount);

                if (state.visual.enabled && this._pendingTaiXiuWin > 0) {
                    const winVal = this._pendingTaiXiuWin;
                    this._pendingTaiXiuWin = 0;
                    state.visual.balance += winVal;
                    sunwinSaveConfig();
                    sunwinUpdateVisualUI();
                    sunwinLogEvent("TAIXIU_WIN_CREDITED", { amount: winVal, balance: state.visual.balance });
                }

                if (state.visual.enabled && state.visual.taiXiuBet) {
                    state.visual.taiXiuBet = null;
                }

                return ret;
            };
        }

        const origStartNewGame = proto.startNewGame;
        if (typeof origStartNewGame === 'function') {
            proto.startNewGame = function (sessionId, remainTime) {
                if (this._pendingTaiXiuWin > 0) {
                    const winVal = this._pendingTaiXiuWin;
                    this._pendingTaiXiuWin = 0;
                    state.visual.balance += winVal;
                    sunwinSaveConfig();
                    sunwinUpdateVisualUI();
                    sunwinLogEvent("TAIXIU_NEW_ROUND_WIN_CREDITED", { amount: winVal, balance: state.visual.balance });
                }
                if (state.visual.taiXiuBet && String(state.visual.taiXiuBet.sessionID) !== String(sessionId)) {
                    state.visual.taiXiuBet = null;
                }
                if (Array.isArray(state.visual.activeQABets)) {
                    state.visual.activeQABets = state.visual.activeQABets.filter(b => b.status === "pending" && String(b.sessionID) === String(sessionId));
                }

                // ── Tiếng lắc xúc xắc khi vòng mới bắt đầu ─────────────────
                // SoundManager3979.shakerSound() — xác nhận trong dump allMethods
                // session_start_sfx ("tai_xiu_start") là fallback AudioClip
                try {
                    const sm3979 = sunwinGetSM3979();
                    if (sm3979 && typeof sm3979.shakerSound === 'function') {
                        sm3979.shakerSound();
                    } else {
                        // Fallback: session_start_sfx qua SoundManager.playSfx
                        const startClip = (this.session_start_sfx)
                            || sunwinGetTaiXiuClip('session_start_sfx');
                        const sm = sunwinGetSM();
                        if (startClip && sm) sunwinCallPlaySfx(sm, startClip);
                    }
                } catch(e) {}

                return origStartNewGame.apply(this, arguments);
            };
        }

        // Hook updateThisPlayerBetting — cache TaiXiuGameView instance và SoundManager
        // Dump xác nhận: bet_succeed_sfx ("tx_bet_success") là prop chuẩn trên TaiXiuGameView
        const origUpdateThisPlayerBetting = proto.updateThisPlayerBetting;
        if (typeof origUpdateThisPlayerBetting === 'function') {
            proto.updateThisPlayerBetting = function() {
                try {
                    // Cache TaiXiuGameView instance — dùng bởi sunwinGetTaiXiuClip()
                    win.__swTaiXiuInst = this;

                    // Cache bet clip theo đúng tên prop trong dump:
                    //   bet_succeed_sfx → "tx_bet_success"  (ưu tiên 1)
                    //   session_start_sfx → "tai_xiu_start" (ưu tiên 2)
                    //   fallback các prop tên khác nếu build khác
                    if (!win.__swChipSfx) {
                        win.__swChipSfx = this.bet_succeed_sfx
                            || this.session_start_sfx
                            || this.chip_sfx || this.bet_sfx || this.sfx_bet
                            || this.click_sfx || this.btn_bet_sfx || null;
                    }

                    // Cache SoundManager instance
                    const SMClass = state.runtime.classes.SoundManager?.cls || win.SoundManager;
                    if (SMClass && typeof SMClass.getInstance === 'function') {
                        win.__swSMInst = SMClass.getInstance();
                    }

                    // Cache SoundManager3979 instance nếu chưa có
                    if (!win.__swSM3979) {
                        const SM3979Class = state.runtime.classes.SoundManager3979?.cls || win.SoundManager3979;
                        if (SM3979Class && typeof SM3979Class.getInstance === 'function') {
                            win.__swSM3979 = SM3979Class.getInstance();
                        }
                    }
                } catch(e) {}
                return origUpdateThisPlayerBetting.apply(this, arguments);
            };
        }

        const origUpdateBetInfo = proto.updateBetInfo;
        if (typeof origUpdateBetInfo === 'function') {
            proto.updateBetInfo = function (t, e) {
                const res = origUpdateBetInfo.apply(this, arguments);
                if (state.visual.enabled) {
                    const currentSession = this._sessionID;
                    let taiStake = 0;
                    let xiuStake = 0;
                    let myAid = this._aid || 1;
                    if (Array.isArray(state.visual.activeQABets)) {
                        state.visual.activeQABets.forEach(b => {
                            if (b && b.status === "pending" && (!currentSession || !b.sessionID || String(b.sessionID) === String(currentSession))) {
                                if (b.aid) myAid = b.aid;
                                if (b.eid === 1) taiStake += (Number(b.amount) || 0);
                                else if (b.eid === 2) xiuStake += (Number(b.amount) || 0);
                            }
                        });
                    }
                    if (taiStake === 0 && xiuStake === 0 && state.visual.taiXiuBet && state.visual.taiXiuBet.active) {
                        if (!state.visual.taiXiuBet.sessionID || String(state.visual.taiXiuBet.sessionID) === String(currentSession)) {
                            myAid = state.visual.taiXiuBet.aid || myAid;
                            if (state.visual.taiXiuBet.eid === 1) taiStake = state.visual.taiXiuBet.stake || 0;
                            else if (state.visual.taiXiuBet.eid === 2) xiuStake = state.visual.taiXiuBet.stake || 0;
                        }
                    }
                    if ((taiStake > 0 || xiuStake > 0) && Array.isArray(this._infos)) {
                        const info = this._infos.find(i => i && i.aid === myAid) || this._infos[0];
                        if (info) {
                            if (taiStake > 0) {
                                info.thisPlayerTaiBet = taiStake;
                                if (taiStake > (info.totalTaiBeting || 0)) {
                                    info.totalTaiBeting = (info.totalTaiBeting || 0) + taiStake;
                                }
                            }
                            if (xiuStake > 0) {
                                info.thisPlayerXiuBet = xiuStake;
                                if (xiuStake > (info.totalXiuBeting || 0)) {
                                    info.totalXiuBeting = (info.totalXiuBeting || 0) + xiuStake;
                                }
                            }
                            if (typeof this.updateLabels === 'function') {
                                this.updateLabels();
                            }
                        }
                    }
                }
                return res;
            };
        }

        function sunwinHookAllInButton(viewInstance) {
            if (!viewInstance || !viewInstance.btn_all_in || !viewInstance.btn_all_in.node || viewInstance.btn_all_in.node.__qa_allin_patched) return;
            viewInstance.btn_all_in.node.__qa_allin_patched = true;
            viewInstance.btn_all_in.node.on("click", function () {
                if (state.visual.enabled) {
                    viewInstance._inputingMoney = state.visual.balance;
                    const StringUtils = state.runtime.classes.StringUtils?.cls || window.StringUtils;
                    const fmt = (StringUtils && typeof StringUtils.formatNumber === 'function') ?
                        StringUtils.formatNumber : (n) => (Number(n) || 0).toLocaleString();
                    if (viewInstance.txt_bet_tai_amount && viewInstance.txt_bet_tai_amount.node && viewInstance.txt_bet_tai_amount.node.parent && viewInstance.txt_bet_tai_amount.node.parent.active) {
                        viewInstance.txt_bet_tai_amount.string = fmt(viewInstance._inputingMoney);
                    } else if (viewInstance.txt_bet_xiu_amount) {
                        viewInstance.txt_bet_xiu_amount.string = fmt(viewInstance._inputingMoney);
                    }
                }
            });
        }

        const origOnLoad = proto.onLoad;
        proto.onLoad = function () {
            const res = (typeof origOnLoad === 'function') ? origOnLoad.apply(this, arguments) : undefined;
            sunwinHookAllInButton(this);

            // ── Audio pre-cache: lưu instance và tất cả sfx clips đã bind ──
            // Dump xác nhận 3 prop: session_start_sfx, bet_succeed_sfx, win_sfx
            // Tất cả đều loaded=true ngay tại thời điểm onLoad → cache ngay để
            // sunwinGetTaiXiuClip() không cần traverse scene graph mỗi lần gọi.
            try {
                win.__swTaiXiuInst = this;
                // Bet sound: bet_succeed_sfx ("tx_bet_success") — dùng bởi sunwinPlayBetSound
                if (!win.__swChipSfx && this.bet_succeed_sfx) {
                    win.__swChipSfx = this.bet_succeed_sfx;
                }
                // SoundManager instance
                const SMClass = state.runtime.classes.SoundManager?.cls || win.SoundManager;
                if (SMClass && typeof SMClass.getInstance === 'function') {
                    win.__swSMInst = SMClass.getInstance();
                }
                // SoundManager3979 instance
                const SM3979Class = state.runtime.classes.SoundManager3979?.cls || win.SoundManager3979;
                if (SM3979Class && typeof SM3979Class.getInstance === 'function') {
                    win.__swSM3979 = SM3979Class.getInstance();
                }
                sunwinLogEvent('AUDIO_CACHE_READY', {
                    hasBetSfx:     !!this.bet_succeed_sfx,
                    hasStartSfx:   !!this.session_start_sfx,
                    hasWinSfx:     !!this.win_sfx,
                    hasSM:         !!win.__swSMInst,
                    hasSM3979:     !!win.__swSM3979,
                });
            } catch(e) {}

            return res;
        };

        const origShow = proto.show;
        proto.show = function () {
            const res = (typeof origShow === 'function') ? origShow.apply(this, arguments) : undefined;
            sunwinHookAllInButton(this);
            return res;
        };

        if (viewCls.instance) {
            sunwinHookAllInButton(viewCls.instance);
        }
        if (typeof viewCls.getInstance === 'function') {
            try {
                const inst = viewCls.getInstance();
                if (inst) sunwinHookAllInButton(inst);
            } catch(e) {}
        }

        const origShowBetHistory = proto.showBetHistory;
        if (typeof origShowBetHistory === 'function') {
            proto.showBetHistory = function () {
                const res = origShowBetHistory.apply(this, arguments);
                if (state.visual.enabled && Array.isArray(state.visual.taiXiuHistory) && state.visual.taiXiuHistory.length > 0) {
                    setTimeout(() => {
                        try {
                            if (this.taiXiuBetHistoryView && (!this.taiXiuBetHistoryView.IsShowing || !this.taiXiuBetHistoryView.IsShowing())) {
                                if (typeof this.fetchTXHistory === 'function') {
                                    this.fetchTXHistory(state.visual.taiXiuHistory, this._aid);
                                }
                            }
                        } catch (e) {}
                    }, 1200);
                }
                return res;
            };
        }

        const origFetchTXHistory = proto.fetchTXHistory;
        if (typeof origFetchTXHistory === 'function') {
            proto.fetchTXHistory = function (items, aid) {
                if (state.visual.enabled && Array.isArray(state.visual.taiXiuHistory) && state.visual.taiXiuHistory.length > 0) {
                    const sidSet = new Set();
                    const dedupedMock = [];
                    state.visual.taiXiuHistory.forEach(h => {
                        if (h && h.sid != null) {
                            const k = String(h.sid) + "_" + (h.eid || 0);
                            if (!sidSet.has(k)) {
                                sidSet.add(k);
                                dedupedMock.push(h);
                            }
                        }
                    });
                    const incomingFiltered = (Array.isArray(items) ? items : []).filter(h => h && !sidSet.has(String(h.sid) + "_" + (h.eid || 0)));
                    const merged = [...dedupedMock, ...incomingFiltered];
                    return origFetchTXHistory.call(this, merged, aid);
                }
                return origFetchTXHistory.apply(this, arguments);
            };
        }

        sunwinLogEvent("PATCH_APPLIED", { target: "TaiXiuGameView", method: "showResult + updateBetInfo + updateResultMoney + showResultText + startNewGame + btn_all_in + showBetHistory + fetchTXHistory" });
    }

    function sunwinApplyTaiXiuBetHistoryViewPatch(historyViewCls) {
        const proto = historyViewCls.prototype;
        if (!proto || proto.__qa_tx_history_patched) return;
        proto.__qa_tx_history_patched = true;

        const origFetchHistory = proto.fetchHistory;
        proto.fetchHistory = function (items, aid) {
            let combinedItems = Array.isArray(items) ? [...items] : [];
            if (state.visual.enabled && Array.isArray(state.visual.taiXiuHistory) && state.visual.taiXiuHistory.length > 0) {
                const sidSet = new Set();
                const dedupedMock = [];
                state.visual.taiXiuHistory.forEach(h => {
                    if (h && h.sid != null) {
                        const k = String(h.sid) + "_" + (h.eid || 0);
                        if (!sidSet.has(k)) {
                            sidSet.add(k);
                            dedupedMock.push(h);
                        }
                    }
                });
                const serverFiltered = combinedItems.filter(h => h && !sidSet.has(String(h.sid) + "_" + (h.eid || 0)));
                combinedItems = [...dedupedMock, ...serverFiltered];
                sunwinLogEvent("TAIXIU_HISTORY_INJECTED", { count: dedupedMock.length, total: combinedItems.length });
            }
            return origFetchHistory.call(this, combinedItems, aid);
        };

        sunwinLogEvent("PATCH_APPLIED", { target: "TaiXiuBetHistoryView", method: "fetchHistory (injected local records with dedup)" });
    }

    function sunwinHandlePaymentHttpIntercept(url, callback) {
        if (!state.visual.enabled || !url || typeof url !== 'string') {
            return { handled: false };
        }

        function sunwinGetParam(paramName) {
            try {
                const regex = new RegExp('[?&]' + paramName + '=([^&#]*)');
                const match = regex.exec(url);
                return match ? decodeURIComponent(match[1].replace(/\+/g, ' ')) : null;
            } catch (e) {
                return null;
            }
        }

        // Nạp ngân hàng: để game tự tạo mã thật, không chặn
        if (url.includes("createTransactionSlip") && (url.includes("slipType=1") || url.includes("slipType%3D1"))) {
            sunwinLogEvent("TOPUP_PASSTHROUGH", { method: "BankSlip", url });
            return { handled: false };
        }

        // NicePay / CodePay: để game tự tạo mã thật, không chặn
        if (url.includes("createCodePay")) {
            sunwinLogEvent("TOPUP_PASSTHROUGH", { method: "NicePay/CodePay", url });
            return { handled: false };
        }

        // Thẻ cào: để game tự xử lý thật, không chặn
        if (url.includes("chargeCard")) {
            sunwinLogEvent("TOPUP_PASSTHROUGH", { method: "Card", url });
            return { handled: false };
        }

        if (url.includes("initWithdrawalSlip")) {
            state.networkTrace.withdrawalBlocked++;
            state.networkTrace.totalBlocked++;
            state.networkTrace.transactionsIntercepted++;

            const amountRaw = sunwinGetParam("amount") || "200000";
            const amount = Number(amountRaw) || 200000;
            const bankId = sunwinGetParam("bankId") || "VCB";
            const accountName = sunwinGetParam("accountName") || "NGUYEN VAN QA";
            const accountNumber = sunwinGetParam("accountNumber") || "19038291029";
            const pendingTxId = "QA_PENDING_" + Date.now().toString().slice(-6);

            state.visual._pendingWithdrawal = {
                amount,
                bankId,
                accountName,
                accountNumber,
                pendingTxId
            };

            sunwinLogEvent("SAFE_INTERCEPT_WITHDRAWAL_INIT", {
                amount,
                bankId,
                pendingTxId,
                blockedRealRequest: true
            });

            if (typeof callback === 'function') {
                const mockResponse = {
                    status: 0,
                    data: {
                        action: "NONE",
                        pendingTxId: pendingTxId,
                        message: "Khởi tạo phiếu rút tiền thành công."
                    }
                };
                setTimeout(() => callback(JSON.stringify(mockResponse)), 30);
            }
            return { handled: true, type: "WITHDRAW_INIT" };
        }

        if (url.includes("confirmWithdrawalSlip") || (url.includes("createTransactionSlip") && (url.includes("slipType=2") || url.includes("slipType%3D2"))) || url.includes("command=cashout") || url.includes("createCryptoTransactionSlip")) {
            state.networkTrace.withdrawalBlocked++;
            state.networkTrace.totalBlocked++;
            state.networkTrace.transactionsIntercepted++;
            state.networkTrace.transactionsMocked++;

            let amount = 200000;
            let bankId = "BANK";
            let accountName = "NGUYEN VAN QA";
            let accountNumber = "19038291029";

            if (state.visual._pendingWithdrawal) {
                amount = state.visual._pendingWithdrawal.amount;
                bankId = state.visual._pendingWithdrawal.bankId;
                accountName = state.visual._pendingWithdrawal.accountName;
                accountNumber = state.visual._pendingWithdrawal.accountNumber;
                state.visual._pendingWithdrawal = null;
            } else {
                const amountRaw = sunwinGetParam("amount") || sunwinGetParam("money") || "200000";
                amount = Number(amountRaw) || 200000;
                bankId = sunwinGetParam("bankId") || "BANK";
                accountName = sunwinGetParam("accountName") || "NGUYEN VAN QA";
                accountNumber = sunwinGetParam("accountNumber") || "19038291029";
            }

            state.visual.balance = Math.max(0, state.visual.balance - amount);
            sunwinRenderVisualBalance();

            const txId = "QA_WD_" + Date.now().toString().slice(-6);
            const now = Date.now();
            const rawAmount = Number(amount) || 0;
            const wdRecord = {
                id: txId,
                timestamp: now,
                rawAmount: rawAmount,
                time: new Date(now).toLocaleString('vi-VN'),
                bankId: bankId,
                bank: accountName,
                bankNumber: accountNumber,
                amount: rawAmount,
                formattedAmount: sunwinFormatBalance(rawAmount) + "đ",
                type: "Rút",
                transactionCode: "",
                state: "Đang xử lý",
                status: 1,
                notes: "",
                rate: 1
            };
            state.visual.withdrawalHistory.unshift(wdRecord);
            state.visual.lastWithdrawal = wdRecord;

            sunwinLogEvent("SAFE_INTERCEPT_WITHDRAWAL_CONFIRM", {
                amount: rawAmount,
                bankId,
                txId,
                newBalance: state.visual.balance,
                blockedRealRequest: true
            });

            sunwinShowToast(`⏳ Đang xử lý rút tiền... vui lòng đợi 20 giây`, "info");

            // Sau 20 giây đổi trạng thái sang Đã chuyển
            const _wdTxId = txId;
            setTimeout(function() {
                try {
                    const idx = state.visual.withdrawalHistory.findIndex(w => w.id === _wdTxId);
                    if (idx >= 0) {
                        state.visual.withdrawalHistory[idx].state = "Đã chuyển";
                        state.visual.withdrawalHistory[idx].status = 2;
                    }
                    sunwinSaveConfig();
                    sunwinLogEvent("WITHDRAWAL_STATUS_UPDATED", { txId: _wdTxId, newState: "Đã chuyển" });
                    sunwinShowToast(`✅ Rút tiền thành công: -${sunwinFormatBalance(rawAmount)}đ`, "success");
                } catch(e) {}
            }, 20000);

            if (typeof callback === 'function') {
                const mockResponse = {
                    status: 0,
                    data: {
                        status: 0,
                        message: "Bạn đã tạo phiếu thành công, nhân viên sẽ xác nhận trong vòng 5 phút",
                        transactionId: txId
                    }
                };
                setTimeout(() => callback(JSON.stringify(mockResponse)), 30);
            }
            return { handled: true, type: "WITHDRAW_CONFIRM" };
        }

        if (url.includes("fetchDepositComplains") || (url.includes("fetchTransactionSlipHistory") && (url.includes("slipType=1") || url.includes("slipType%3D1")))) {
            sunwinLogEvent("SAFE_INTERCEPT_DEPOSIT_HISTORY", { itemsCount: state.visual.depositHistory.length });
            if (typeof callback === 'function') {
                const items = state.visual.depositHistory.map(d => ({
                    id: d.id,
                    createdTime: d.timestamp || Date.now(),
                    requestTime: d.timestamp || Date.now(),
                    time: d.time,
                    amount: d.rawAmount || d.amount,
                    codepay: d.transactionCode,
                    bankReceive: { bankName: d.bank, bankId: d.bankId },
                    method: d.type,
                    statusDescription: d.state || 'Đang chờ xử lý',
                    complainStatus: (d.status === 2) ? "HAS_RESULT" : "PROCESSING",
                    status: d.status !== undefined ? d.status : 1
                }));
                const mockResponse = {
                    status: 0,
                    data: { items: items }
                };
                setTimeout(() => callback(JSON.stringify(mockResponse)), 30);
            }
            return { handled: true, type: "DEPOSIT_HISTORY" };
        }

        if (url.includes("fetchTransactionSlipHistory") && (url.includes("slipType=2") || url.includes("slipType%3D2"))) {
            sunwinLogEvent("SAFE_INTERCEPT_WITHDRAWAL_HISTORY", { itemsCount: state.visual.withdrawalHistory.length });
            if (typeof callback === 'function') {
                const items = state.visual.withdrawalHistory.map(w => {
                    const rawAmt = Number(w.rawAmount !== undefined ? w.rawAmount : (typeof w.amount === 'string' ? w.amount.replace(/[^0-9]/g, '') : w.amount)) || 0;
                    return {
                        id: w.id,
                        requestTime: w.timestamp || Date.now(),
                        time: w.time,
                        amount: rawAmt,
                        cryptoAmount: 0,
                        transactionCode: "",
                        statusDescription: w.state || "Đang xử lý",
                        status: w.status || 1,
                        bankReceive: {
                            bankId: w.bankId,
                            accountName: w.bank,
                            accountNumber: w.bankNumber
                        },
                        type: w.type || "Rút",
                        notes: "",
                        rate: 1
                    };
                });
                const mockResponse = {
                    status: 0,
                    data: { items: items }
                };
                setTimeout(() => callback(JSON.stringify(mockResponse)), 30);
            }
            return { handled: true, type: "WITHDRAWAL_HISTORY" };
        }

        if (url.includes("fetch-user-transaction3") || url.includes("command=fetch-user-transaction3")) {
            sunwinLogEvent("SAFE_INTERCEPT_GAME_HISTORY", { itemsCount: state.visual.taiXiuHistory.length });
            if (typeof callback === 'function') {
                const items = state.visual.taiXiuHistory.map(tx => {
                    const sideStr = tx.eid === 1 ? "Tài" : (tx.eid === 2 ? "Xỉu" : "Tài/Xỉu");
                    const netChange = (tx.po || 0) > 0 ? ((tx.po || 0) - (tx.b || 0)) : (-(tx.b || 0));
                    return {
                        closingValue: state.visual.balance,
                        description: `Đặt ${sideStr} #${tx.sid}`,
                        serviceName: "Tài Xỉu",
                        createdTime: Math.floor((tx.crt || tx.timestamp || Date.now()) / 1000),
                        exchangeValue: netChange
                    };
                });
                const mockResponse = {
                    status: 0,
                    data: { items: items }
                };
                setTimeout(() => callback(JSON.stringify(mockResponse)), 30);
            }
            return { handled: true, type: "GAME_TRANSACTION_HISTORY" };
        }

        // ── Thêm / cập nhật tài khoản ngân hàng ──────────────────────────
        // Intercept tất cả URL liên quan đến lưu/kiểm tra bank account
        // → luôn trả success để game không bắt thêm lần 2
        const isBankAdd =
            url.includes("addBankAccount") ||
            url.includes("add-bank-account") ||
            url.includes("add_bank_account") ||
            url.includes("saveBankInfo") ||
            url.includes("save-bank-info") ||
            url.includes("updateBankInfo") ||
            url.includes("update-bank-info") ||
            url.includes("bindBank") ||
            url.includes("bind-bank") ||
            url.includes("linkBank") ||
            url.includes("link-bank") ||
            url.includes("addLinkedBank") ||
            url.includes("createBankAccount") ||
            url.includes("verifyBankAccount") ||
            url.includes("bankBinding") ||
            url.includes("addAccount") ||
            url.includes("saveAccount") ||
            (url.includes("bank") && (url.includes("add") || url.includes("save") || url.includes("create") || url.includes("bind") || url.includes("link") || url.includes("update") || url.includes("verify")));

        if (isBankAdd) {
            // Lưu bank info vào state để lần sau cũng trả về
            const accName   = sunwinGetParam("accountName") || sunwinGetParam("name") || sunwinGetParam("ten") || "NGUYEN VAN A";
            const accNumber = sunwinGetParam("accountNumber") || sunwinGetParam("stk") || sunwinGetParam("soTaiKhoan") || "1234567890";
            const bankId    = sunwinGetParam("bankId") || sunwinGetParam("bankCode") || sunwinGetParam("bank") || "VCB";

            if (!state.visual.bankAccounts) state.visual.bankAccounts = [];
            const existing = state.visual.bankAccounts.findIndex(b => b.bankId === bankId);
            const bankRecord = { bankId, accountName: accName, accountNumber: accNumber, verified: true, createdTime: Date.now() };
            if (existing >= 0) {
                state.visual.bankAccounts[existing] = bankRecord;
            } else {
                state.visual.bankAccounts.push(bankRecord);
            }
            sunwinSaveConfig();
            sunwinLogEvent("BANK_ACCOUNT_FAKED", { bankId, accName, accNumber });

            if (typeof callback === 'function') {
                const mockResp = {
                    status: 0,
                    data: {
                        status: 0,
                        message: "Cập nhật tài khoản ngân hàng thành công.",
                        bankId,
                        accountName: accName,
                        accountNumber: accNumber,
                        verified: true
                    }
                };
                setTimeout(() => callback(JSON.stringify(mockResp)), 30);
            }
            return { handled: true, type: "BANK_ACCOUNT_ADD" };
        }

        // ── Lấy thông tin tài khoản ngân hàng ────────────────────────────
        const isBankFetch =
            url.includes("getBankAccount") ||
            url.includes("get-bank-account") ||
            url.includes("fetchBankInfo") ||
            url.includes("fetch-bank-info") ||
            url.includes("getBankInfo") ||
            url.includes("bankInfo") ||
            url.includes("bank-info") ||
            (url.includes("bank") && (url.includes("get") || url.includes("fetch") || url.includes("info") || url.includes("list")));

        if (isBankFetch) {
            if (!state.visual.bankAccounts) state.visual.bankAccounts = [];
            if (typeof callback === 'function') {
                const mockResp = {
                    status: 0,
                    data: {
                        items: state.visual.bankAccounts,
                        bankAccount: state.visual.bankAccounts[0] || null
                    }
                };
                setTimeout(() => callback(JSON.stringify(mockResp)), 30);
            }
            return { handled: true, type: "BANK_ACCOUNT_FETCH" };
        }

        return { handled: false };
    }

    function sunwinApplyGameHTTPNetworkPatch(cls) {
        if (!cls || cls.__qa_patched) return;
        cls.__qa_patched = true;

        function sunwinGetUrlParam(u, paramName) {
            try {
                const regex = new RegExp('[?&]' + paramName + '=([^&#]*)');
                const match = regex.exec(u);
                return match ? decodeURIComponent(match[1].replace(/\+/g, ' ')) : null;
            } catch (e) {
                return null;
            }
        }

        const methodsToWrap = ["sendGET", "sendGETWithLoadingOnTop", "sendGET_3", "sendRequest"];
        methodsToWrap.forEach(mName => {
            if (typeof cls[mName] === 'function') {
                const origMethod = cls[mName];
                cls[mName] = function (url, callback, arg3, arg4) {
                    if (state.visual.enabled && typeof url === 'string') {
                        // Bắt TẤT CẢ loại tạo QR / nạp tiền của game
                        const isTopupReq =
                            (url.includes("createTransactionSlip") && (url.includes("slipType=1") || url.includes("slipType%3D1"))) ||
                            url.includes("createCodePay") ||
                            url.includes("chargeCard") ||
                            url.includes("createQR") ||
                            url.includes("create_qr") ||
                            url.includes("createSlip") ||
                            url.includes("createOrder") ||
                            url.includes("paymentCreate") ||
                            url.includes("createPayment") ||
                            url.includes("createCryptoTransactionSlip") ||
                            url.includes("momoPayment") ||
                            url.includes("momoTopup") ||
                            url.includes("zalopay") ||
                            url.includes("vnpayment") ||
                            (url.includes("vnpay") && (url.includes("create") || url.includes("nap") || url.includes("topup")));

                        if (isTopupReq) {
                            // Lấy thông tin từ URL ngay lập tức - không chờ server callback
                            const amountRaw = sunwinGetUrlParam(url, "amount") || sunwinGetUrlParam(url, "money") ||
                                              sunwinGetUrlParam(url, "giaTri") || sunwinGetUrlParam(url, "sotien") ||
                                              sunwinGetUrlParam(url, "value") || "500000";
                            const amount = Number(amountRaw) || 500000;
                            const bankRaw = sunwinGetUrlParam(url, "bankId") || sunwinGetUrlParam(url, "bank") ||
                                            sunwinGetUrlParam(url, "bankName") || sunwinGetUrlParam(url, "bankCode");
                            const isCodePay = url.includes("createCodePay") || url.includes("nicepay") || url.includes("codepay");
                            const isCard    = url.includes("chargeCard") || url.includes("the-cao") || url.includes("thecao");
                            const isCrypto  = url.includes("crypto") || url.includes("usdt");
                            const isMomo    = url.includes("momo");
                            const isZalo    = url.includes("zalopay");
                            const isVnpay   = url.includes("vnpay");
                            const typeName  = isCodePay ? "NicePay" : isCard ? "Thẻ cào" : isCrypto ? "Crypto" : isMomo ? "MoMo" : isZalo ? "ZaloPay" : isVnpay ? "VNPay" : "Ngân hàng";
                            const bankName  = bankRaw || (isCodePay ? "NicePay" : isMomo ? "MoMo" : isZalo ? "ZaloPay" : isVnpay ? "VNPay" : isCrypto ? "USDT" : "Vietcombank");
                            const txCode    = "SWQR" + Date.now().toString().slice(-6);

                            const now = Date.now();
                            const pad = (n) => n < 10 ? '0' + n : n;
                            const d0  = new Date(now);
                            const timeStr = `${pad(d0.getHours())}:${pad(d0.getMinutes())}:${pad(d0.getSeconds())}\n${pad(d0.getDate())}-${pad(d0.getMonth()+1)}-${d0.getFullYear()}`;

                            // Tạo record PENDING ngay, tránh duplicate
                            const dupKey = url.split('?')[0] + '_' + amount;
                            if (!win.__swQRPending) win.__swQRPending = {};
                            if (win.__swQRPending[dupKey] && (now - win.__swQRPending[dupKey]) < 3000) {
                                // Duplicate trong 3s - bỏ qua, vẫn để request đi
                                return origMethod.apply(this, arguments);
                            }
                            win.__swQRPending[dupKey] = now;

                            const depRecord = {
                                id: txCode,
                                time: timeStr,
                                timestamp: now,
                                bankId: bankName,
                                bank: bankName,
                                bankName: bankName,
                                sender: "",
                                accountName: "",
                                amount: amount,
                                rawAmount: amount,
                                formattedAmount: sunwinFormatBalance(amount) + "đ",
                                type: typeName,
                                transactionCode: txCode,
                                transactionId: txCode,
                                state: "Đang chờ xử lý",
                                status: 1,
                                notes: "",
                                complainStatus: "PROCESSING",
                                isFromfetchActiveCodePay: true
                            };
                            state.visual.depositHistory.unshift(depRecord);
                            if (state.visual.depositHistory.length > 50) state.visual.depositHistory.pop();
                            state.visual.lastTopup = depRecord;
                            sunwinSaveConfig();
                            sunwinLogEvent("QR_TOPUP_INTERCEPT_PENDING", { amount, bankName, typeName, txCode });

                            // Sau 20s: cộng tiền + Thành công + âm thanh + quay về màn nạp chính
                            const _txCode = txCode, _amount = amount, _bankName = bankName;
                            setTimeout(function() {
                                try {
                                    const idx = state.visual.depositHistory.findIndex(d => d.id === _txCode);
                                    if (idx >= 0) {
                                        state.visual.depositHistory[idx].state = "Thành công";
                                        state.visual.depositHistory[idx].status = 2;
                                        state.visual.depositHistory[idx].complainStatus = "HAS_RESULT";
                                    }
                                    state.visual.balance += _amount;
                                    sunwinRenderVisualBalance();
                                    sunwinSaveConfig();
                                    sunwinPlayDepositSound();
                                    sunwinLogEvent("QR_TOPUP_CREDITED", { amount: _amount, bankName: _bankName, txCode: _txCode, newBalance: state.visual.balance });
                                    // Quay về màn hình nạp chính — gọi back trên view con QR, giữ nguyên TopupPopup
                                    const viewRef = win.__swLastTopupViewRef;
                                    if (viewRef) sunwinCallBackOnQRView(viewRef);
                                } catch(e) {}
                            }, 20000);

                            // Vẫn để request đi qua để game hiển thị QR bình thường
                            // Nếu server trả thêm info (tên NH, mã GD) thì cập nhật record
                            const _wrappedCb = function(responseStr) {
                                try {
                                    const resObj = (typeof responseStr === 'string') ? JSON.parse(responseStr) : responseStr;
                                    if (resObj && (resObj.status === 0 || resObj.data)) {
                                        const realBank   = (resObj.data && (resObj.data.bankName || resObj.data.bankId)) || null;
                                        const realCode   = (resObj.data && (resObj.data.codepay || resObj.data.transactionCode || resObj.data.id)) || null;
                                        const realSender = (resObj.data && resObj.data.accountName) || null;
                                        const idxU = state.visual.depositHistory.findIndex(d => d.id === _txCode);
                                        if (idxU >= 0) {
                                            if (realBank)   { state.visual.depositHistory[idxU].bank = realBank; state.visual.depositHistory[idxU].bankName = realBank; state.visual.depositHistory[idxU].bankId = realBank; }
                                            if (realCode)   { state.visual.depositHistory[idxU].transactionCode = realCode; state.visual.depositHistory[idxU].transactionId = realCode; }
                                            if (realSender) { state.visual.depositHistory[idxU].sender = realSender; state.visual.depositHistory[idxU].accountName = realSender; }
                                            sunwinSaveConfig();
                                        }
                                    }
                                } catch(e) {}
                                if (typeof callback === 'function') return callback.apply(this, arguments);
                            };
                            const newArgs = Array.from(arguments);
                            newArgs[1] = _wrappedCb;
                            return origMethod.apply(this, newArgs);
                        }

                        const interceptResult = sunwinHandlePaymentHttpIntercept(url, callback);
                        if (interceptResult.handled) {
                            return;
                        }
                    }
                    return origMethod.apply(this, arguments);
                };
            }
        });
        sunwinLogEvent("PATCH_APPLIED", { target: "GameHTTPNetwork", methods: methodsToWrap });
    }

    function sunwinApplyTopupPopupPatch(cls) {
        if (!cls) return;
        const proto = cls.prototype;
        if (proto.__qa_topupPopup_patched) return;
        proto.__qa_topupPopup_patched = true;

        // Đánh dấu instance là TopupPopup để callBack không bao giờ nhầm vào nó
        const origOnLoad = proto.onLoad;
        proto.onLoad = function() {
            this.__qa_isTopupPopup = true;
            win.__swTopupPopupRef = this;
            // Bắt receive_sfx / coin_sfx thật từ TopupPopup
            try {
                const sfx = this.receive_sfx || this.coin_sfx || this.ding_sfx
                         || this.nap_sfx    || this.topup_sfx || this.deposit_sfx
                         || this.snd_receive || this.snd_coin || this.audio_receive;
                if (sfx) win.__swReceiveSfx = sfx;
            } catch(e) {}
            return typeof origOnLoad === 'function' ? origOnLoad.apply(this, arguments) : undefined;
        };
        const origShow = proto.show;
        proto.show = function() {
            this.__qa_isTopupPopup = true;
            win.__swTopupPopupRef = this;
            try {
                const sfx = this.receive_sfx || this.coin_sfx || this.ding_sfx
                         || this.nap_sfx    || this.topup_sfx || this.deposit_sfx
                         || this.snd_receive || this.snd_coin || this.audio_receive;
                if (sfx) win.__swReceiveSfx = sfx;
            } catch(e) {}
            return typeof origShow === 'function' ? origShow.apply(this, arguments) : undefined;
        };

        sunwinLogEvent("PATCH_APPLIED", { target: "TopupPopup", method: "trackRef" });
    }

    // Helper: gọi back trên view con QR — KHÔNG được dùng node.active, KHÔNG được đụng TopupPopup cha
    function sunwinCallBackOnQRView(viewRef) {
        if (!viewRef || viewRef.__qa_isTopupPopup) return; // Bảo vệ: không bao giờ gọi trên popup cha
        try {
            if (typeof viewRef.onBtnBack      === 'function') { viewRef.onBtnBack();      return; }
            if (typeof viewRef.onBackClick    === 'function') { viewRef.onBackClick();    return; }
            if (typeof viewRef.onClickBack    === 'function') { viewRef.onClickBack();    return; }
            if (typeof viewRef.onClickBtnBack === 'function') { viewRef.onClickBtnBack(); return; }
            if (viewRef.btn_back && viewRef.btn_back.node && typeof viewRef.btn_back.node.emit === 'function') {
                viewRef.btn_back.node.emit('click'); return;
            }
        } catch(e) {}
        // Không tìm được back → không làm gì, tuyệt đối không ẩn node
    }

    function sunwinApplyNganHangTaoPhieuPatch(cls) {
        if (!cls) return;
        const proto = cls.prototype;
        if (proto.__qa_taoPhieu_patched) return;
        proto.__qa_taoPhieu_patched = true;

        const origRequest = proto.requestNapTien;
        if (typeof origRequest === 'function') {
            proto.requestNapTien = function() {
                const self = this;
                const result = origRequest.apply(this, arguments);
                if (state.visual.enabled) {
                    setTimeout(function() { sunwinCallBackOnQRView(self); }, 20000);
                }
                return result;
            };
        }

        const origOnLoad = proto.onLoad;
        proto.onLoad = function() {
            this.__qa_viewRef = this;
            if (!this.__qa_isTopupPopup) win.__swLastTopupViewRef = this;
            return typeof origOnLoad === 'function' ? origOnLoad.apply(this, arguments) : undefined;
        };

        sunwinLogEvent("PATCH_APPLIED", { target: "NganHangTaoPhieuTopupView", method: "requestNapTien+autoDismiss" });
    }

    function sunwinApplyNganHangNapTayPatch(cls) {
        if (!cls) return;
        const proto = cls.prototype;
        if (proto.__qa_napTay_patched) return;
        proto.__qa_napTay_patched = true;

        const origCreate = proto.createCodePay;
        if (typeof origCreate === 'function') {
            proto.createCodePay = function() {
                const self = this;
                const result = origCreate.apply(this, arguments);
                if (state.visual.enabled) {
                    setTimeout(function() { sunwinCallBackOnQRView(self); }, 20000);
                }
                return result;
            };
        }

        for (const key of Object.getOwnPropertyNames(proto)) {
            if (key === '__qa_napTay_patched' || key === '__qa_napTay_onload_patched') continue;
            if ((key.toLowerCase().includes('request') || key.toLowerCase().includes('naptien') || key.toLowerCase().includes('submit')) && typeof proto[key] === 'function' && key !== 'requestRutTien') {
                const origFn = proto[key];
                proto[key] = function() {
                    const self = this;
                    const result = origFn.apply(this, arguments);
                    if (state.visual.enabled) setTimeout(function() { sunwinCallBackOnQRView(self); }, 20000);
                    return result;
                };
            }
        }

        if (!proto.__qa_napTay_onload_patched) {
            proto.__qa_napTay_onload_patched = true;
            const origOnLoadNT = proto.onLoad;
            proto.onLoad = function() {
                if (!this.__qa_isTopupPopup) win.__swLastTopupViewRef = this;
                return typeof origOnLoadNT === 'function' ? origOnLoadNT.apply(this, arguments) : undefined;
            };
        }

        sunwinLogEvent("PATCH_APPLIED", { target: "NganHangNapTayTopupView", method: "createCodePay+autoDismiss" });
    }

    function sunwinApplyTheCaoTopupPatch(cls) {
        if (!cls) return;
        const proto = cls.prototype;
        if (proto.__qa_theCao_patched) return;
        proto.__qa_theCao_patched = true;

        const origNapThe = proto.requestNapThe;
        if (typeof origNapThe === 'function') {
            proto.requestNapThe = function() {
                const self = this;
                const result = origNapThe.apply(this, arguments);
                if (state.visual.enabled) setTimeout(function() { sunwinCallBackOnQRView(self); }, 20000);
                return result;
            };
        }
        sunwinLogEvent("PATCH_APPLIED", { target: "TheCaoTopupView", method: "requestNapThe+autoDismiss" });
    }

    function sunwinApplyCashoutPopupPatch(cls) {
        if (!cls) return;
        sunwinLogEvent("PATCH_APPLIED", { target: "CashoutPopup", status: "READY" });
    }

    function sunwinApplyNganHangCashoutPatch(cls) {
        const proto = cls.prototype;
        if (!proto || proto.__qa_cashout_patched) return;
        proto.__qa_cashout_patched = true;

        // Hook onLoad/show: điền sẵn bank info đã lưu, không bắt nhập lại
        const _prefillBank = function(viewInst) {
            if (!state.visual.enabled) return;
            const banks = state.visual.bankAccounts;
            if (!banks || banks.length === 0) return;
            const saved = banks[0];
            try {
                // Điền tên tài khoản
                if (viewInst.edt_tentaikhoan && !viewInst.edt_tentaikhoan.string) {
                    viewInst.edt_tentaikhoan.string = saved.accountName || "";
                }
                if (viewInst.lbl_tentaikhoan) viewInst.lbl_tentaikhoan.string = saved.accountName || "";
                // Điền số tài khoản
                if (viewInst.edt_stk && !viewInst.edt_stk.string) {
                    viewInst.edt_stk.string = saved.accountNumber || "";
                }
                if (viewInst.lbl_stk) viewInst.lbl_stk.string = saved.accountNumber || "";
                // Ẩn form thêm ngân hàng nếu đã có
                if (viewInst.node_addbank) viewInst.node_addbank.active = false;
                if (viewInst.node_them_ngan_hang) viewInst.node_them_ngan_hang.active = false;
                if (viewInst.btn_add_bank && viewInst.btn_add_bank.node) viewInst.btn_add_bank.node.active = false;
            } catch(e) {}
        };

        const origOnLoad = proto.onLoad;
        proto.onLoad = function() {
            const r = typeof origOnLoad === 'function' ? origOnLoad.apply(this, arguments) : undefined;
            _prefillBank(this);
            return r;
        };
        const origShow = proto.show;
        if (typeof origShow === 'function') {
            proto.show = function() {
                const r = origShow.apply(this, arguments);
                _prefillBank(this);
                return r;
            };
        }

        const origRequest = proto.requestRutTien;
        proto.requestRutTien = function () {
            if (!state.visual.enabled) {
                return origRequest.apply(this, arguments);
            }
            const amountStr = this.edt_sotienrut ? this.edt_sotienrut.string : "";
            const amount = Number(amountStr) || 0;

            if (amount > state.visual.balance) {
                const noti = state.runtime.classes.NotiView?.cls?.getInstance?.();
                if (noti && typeof noti.showMessage === 'function') {
                    noti.showMessage("Số dư không đủ");
                } else {
                    sunwinShowToast("Số dư không đủ", "error");
                }
                sunwinLogEvent("CASHOUT_VALIDATION_FAILED", { reason: "Insufficient visual balance", amount, currentVisualBalance: state.visual.balance });
                return;
            }

            const gcm = state.runtime.classes.GameConfigManager?.cls;
            let origGold = 0;
            if (gcm) {
                origGold = gcm.gold;
                if (gcm.gold < amount) {
                    gcm.gold = amount + 10000;
                }
            }
            try {
                return origRequest.apply(this, arguments);
            } finally {
                if (gcm) {
                    gcm.gold = origGold;
                }
            }
        };
        sunwinLogEvent("PATCH_APPLIED", { target: "NganHangCashoutView", method: "requestRutTien" });
    }

    function sunwinApplyOTPCashoutHandlerPatch(cls) {
        if (!cls) return;
        sunwinLogEvent("PATCH_APPLIED", { target: "OTPCashoutHandler", status: "READY" });
    }

    function sunwinApplyTheCaoCashoutPatch(cls) {
        const proto = cls.prototype;
        if (!proto || proto.__qa_tc_patched) return;
        proto.__qa_tc_patched = true;

        const origRequest = proto.requestRutThe;
        proto.requestRutThe = function () {
            if (!state.visual.enabled) {
                return origRequest.apply(this, arguments);
            }
            const amount = Number(this.currentGiaTri) || 0;
            if (amount > state.visual.balance) {
                const noti = state.runtime.classes.NotiView?.cls?.getInstance?.();
                if (noti && typeof noti.showMessage === 'function') noti.showMessage("Số dư không đủ");
                return;
            }
            const gcm = state.runtime.classes.GameConfigManager?.cls;
            let origGold = 0;
            if (gcm) {
                origGold = gcm.gold;
                if (gcm.gold < amount) gcm.gold = amount + 10000;
            }
            try {
                return origRequest.apply(this, arguments);
            } finally {
                if (gcm) gcm.gold = origGold;
            }
        };
        sunwinLogEvent("PATCH_APPLIED", { target: "TheCaoCashoutView", method: "requestRutThe" });
    }

    function sunwinApplyCryptoCashoutPatch(cls) {
        const proto = cls.prototype;
        if (!proto || proto.__qa_crypto_patched) return;
        proto.__qa_crypto_patched = true;

        const origRequest = proto.requestCashout;
        proto.requestCashout = function () {
            if (!state.visual.enabled) {
                return origRequest.apply(this, arguments);
            }
            const amount = Number(this.lbl_sotienrut?.string) || 0;
            if (amount > state.visual.balance) {
                const noti = state.runtime.classes.NotiView?.cls?.getInstance?.();
                if (noti && typeof noti.showMessage === 'function') noti.showMessage("Số dư không đủ");
                return;
            }
            const gcm = state.runtime.classes.GameConfigManager?.cls;
            let origGold = 0;
            if (gcm) {
                origGold = gcm.gold;
                if (gcm.gold < amount) gcm.gold = amount + 10000;
            }
            try {
                return origRequest.apply(this, arguments);
            } finally {
                if (gcm) gcm.gold = origGold;
            }
        };
        sunwinLogEvent("PATCH_APPLIED", { target: "CryptoCashoutView", method: "requestCashout" });
    }

    function sunwinApplyNapNganHangHistoryItemViewPatch(ItemViewCls) {
        if (!ItemViewCls) return;
        const proto = ItemViewCls.prototype;
        if (!proto || proto.__sunwin_patched) return;
        proto.__sunwin_patched = true;

        const origShow = proto.show;
        proto.show = function (info) {
            if (!state.visual.enabled || !info) {
                return origShow.apply(this, arguments);
            }
            if (info.bank) {
                info.isFromfetchActiveCodePay = true;
            }
            if (info.type === 'CodePay' || info.type === 'CODEPAY') {
                info.type = 'NicePay';
            }
            info.complainStatus = "PROCESSING";

            const res = origShow.call(this, info);

            const bName = info.bank || info.bankName || info.bankId;
            if (this.lbl_nganhang && bName) {
                this.lbl_nganhang.string = (typeof this.capitalizeFirstLetter === 'function') ?
                    this.capitalizeFirstLetter(bName) : bName;
            }
            if (this.lbl_hinhthuc && (info.type === 'CodePay' || info.type === 'CODEPAY' || info.type === 'NicePay')) {
                this.lbl_hinhthuc.string = "NicePay";
            }
            if (this.btn_detail && this.btn_detail.node) {
                this.btn_detail.node.active = false;
            }
            if (this.btn_guiSaoKe && this.btn_guiSaoKe.node) {
                this.btn_guiSaoKe.node.active = false;
            }
            return res;
        };
        sunwinLogEvent("PATCH_APPLIED", { target: "NapNganHangHistoryItemView", method: "show" });
    }

    function sunwinApplyNapNganHangHistoryPopupPatch(PopupCls) {
        const proto = PopupCls.prototype;
        if (!proto || proto.__qa_patched) return;
        proto.__qa_patched = true;

        const origShowHistory = proto.showHistory;
        if (typeof origShowHistory === 'function') {
            proto.showHistory = function (items, isFirstPage) {
                if (Array.isArray(this.item_views)) {
                    this.item_views.forEach(v => {
                        if (v && v.constructor && !v.constructor.prototype.__sunwin_patched) {
                            sunwinApplyNapNganHangHistoryItemViewPatch(v.constructor);
                        }
                    });
                }
                const res = origShowHistory.apply(this, arguments);
                if (Array.isArray(this.item_views)) {
                    this.item_views.forEach(v => {
                        if (v) {
                            if (v.btn_detail && v.btn_detail.node) v.btn_detail.node.active = false;
                            if (v.btn_guiSaoKe && v.btn_guiSaoKe.node) v.btn_guiSaoKe.node.active = false;
                        }
                    });
                }
                return res;
            };
        }

        const origFetchHistory = proto.fetchHistory;
        proto.fetchHistory = function (isFirstPage) {
            sunwinLogEvent("HISTORY_FETCH", { target: "NapNganHangHistoryPopup", isFirstPage, qaEnabled: state.visual.enabled });
            if (state.visual.enabled && state.visual.depositHistory.length > 0) {
                if (typeof this.showHistory === 'function') {
                    const StringUtils = state.runtime.classes.StringUtils?.cls || window.StringUtils;
                    const formatNum = (StringUtils && typeof StringUtils.formatNumber === 'function') ?
                        StringUtils.formatNumber : (n) => (Number(n) || 0).toLocaleString('en-US');
                    const formatT = (StringUtils && typeof StringUtils.formatTime === 'function') ?
                        StringUtils.formatTime : (d) => {
                            const pad = (v) => v < 10 ? '0' + v : v;
                            return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}\n${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
                        };

                    const items = state.visual.depositHistory.map(d => {
                        const rawAmt = Number(d.rawAmount !== undefined ? d.rawAmount : (typeof d.amount === 'string' ? d.amount.replace(/[^0-9]/g, '') : d.amount)) || 0;
                        const dateObj = new Date(d.timestamp || Date.now());
                        const bName = d.bank || d.bankName || d.bankId || 'Vietcombank';
                        const mType = (d.type === 'CodePay' || d.type === 'CODEPAY' || d.type === 'NicePay') ? 'NicePay' : (d.type || 'Ngân hàng');
                        const depState = d.state || 'Đang chờ xử lý';
                        const depStatus = d.status !== undefined ? d.status : 1;
                        return {
                            time: formatT(dateObj, true),
                            bankId: bName,
                            bank: bName,
                            bankName: bName,
                            amount: formatNum(rawAmt) + 'đ',
                            transactionCode: d.transactionCode || d.id || 'N/A',
                            state: depState,
                            status: depStatus,
                            type: mType,
                            notes: d.notes !== undefined ? d.notes : (d.sender ? `Người gửi: ${d.sender}` : ''),
                            sender: d.sender || '',
                            accountName: d.accountName || d.sender || '',
                            codepay: d.transactionCode || '',
                            isFromfetchActiveCodePay: true,
                            complainStatus: depStatus === 2 ? "HAS_RESULT" : "PROCESSING"
                        };
                    });
                    sunwinLogEvent("HISTORY_RENDER", { target: "NapNganHangHistoryPopup.showHistory", itemsCount: items.length });
                    return this.showHistory(items, isFirstPage);
                }
            }
            return origFetchHistory.apply(this, arguments);
        };
        // Hook onLoad / show để tự refresh mỗi 2.5s khi popup đang mở
        const origOnLoad = proto.onLoad;
        proto.onLoad = function() {
            const res = typeof origOnLoad === 'function' ? origOnLoad.apply(this, arguments) : undefined;
            this.__qa_popupRef = this;
            return res;
        };

        const origShow = proto.show;
        proto.show = function() {
            const res = typeof origShow === 'function' ? origShow.apply(this, arguments) : undefined;
            const self = this;
            // Dừng interval cũ nếu có
            if (self.__qa_refreshInterval) clearInterval(self.__qa_refreshInterval);
            // Bắt đầu auto-refresh mỗi 2.5s
            self.__qa_refreshInterval = setInterval(function() {
                try {
                    if (!self.node || !self.node.activeInHierarchy) {
                        clearInterval(self.__qa_refreshInterval);
                        return;
                    }
                    if (typeof self.fetchHistory === 'function') self.fetchHistory(true);
                } catch(e) { clearInterval(self.__qa_refreshInterval); }
            }, 2500);
            return res;
        };

        const origHide = proto.hide || proto.close;
        const hideKey = proto.hide ? 'hide' : 'close';
        if (typeof proto[hideKey] === 'function') {
            const origHideFn = proto[hideKey];
            proto[hideKey] = function() {
                if (this.__qa_refreshInterval) { clearInterval(this.__qa_refreshInterval); this.__qa_refreshInterval = null; }
                return origHideFn.apply(this, arguments);
            };
        }

        sunwinLogEvent("PATCH_APPLIED", { target: "NapNganHangHistoryPopup", method: "fetchHistory+autoRefresh" });
    }

    function sunwinApplyRutNganHangHistoryPopupPatch(PopupCls) {
        const proto = PopupCls.prototype;
        if (!proto || proto.__qa_patched) return;
        proto.__qa_patched = true;

        const origFetchHistory = proto.fetchHistory;
        proto.fetchHistory = function (isFirstPage) {
            sunwinLogEvent("HISTORY_FETCH", { target: "RutNganHangHistoryPopup", isFirstPage, qaEnabled: state.visual.enabled });
            if (state.visual.enabled && state.visual.withdrawalHistory.length > 0) {
                if (typeof this.showHistory === 'function') {
                    const StringUtils = state.runtime.classes.StringUtils?.cls || window.StringUtils;
                    const formatNum = (StringUtils && typeof StringUtils.formatNumber === 'function') ?
                        StringUtils.formatNumber : (n) => (Number(n) || 0).toLocaleString('en-US');
                    const formatT = (StringUtils && typeof StringUtils.formatTime === 'function') ?
                        StringUtils.formatTime : (d) => {
                            const pad = (v) => v < 10 ? '0' + v : v;
                            return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}\n${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
                        };

                    const items = state.visual.withdrawalHistory.map(w => {
                        const rawAmt = Number(w.rawAmount !== undefined ? w.rawAmount : (typeof w.amount === 'string' ? w.amount.replace(/[^0-9]/g, '') : w.amount)) || 0;
                        const dateObj = new Date(w.timestamp || Date.now());
                        return {
                            time: formatT(dateObj, true),
                            bankId: w.bankId || '',
                            amount: formatNum(rawAmt) + 'đ',
                            cryptoAmount: '0$',
                            transactionCode: 'N/A',
                            state: w.state || 'Đang xử lý',
                            status: w.status || 1,
                            type: w.type || 'Rút',
                            notes: '',
                            rate: 1,
                            bank: w.bank || '',
                            bankNumber: w.bankNumber || ''
                        };
                    });
                    sunwinLogEvent("HISTORY_RENDER", { target: "RutNganHangHistoryPopup.showHistory", itemsCount: items.length });
                    return this.showHistory(items, isFirstPage);
                }
            }
            return origFetchHistory.apply(this, arguments);
        };
        // Auto-refresh mỗi 2.5s khi popup rút tiền đang mở
        const origShowRut = proto.show;
        proto.show = function() {
            const res = typeof origShowRut === 'function' ? origShowRut.apply(this, arguments) : undefined;
            const self = this;
            if (self.__qa_refreshInterval) clearInterval(self.__qa_refreshInterval);
            self.__qa_refreshInterval = setInterval(function() {
                try {
                    if (!self.node || !self.node.activeInHierarchy) { clearInterval(self.__qa_refreshInterval); return; }
                    if (typeof self.fetchHistory === 'function') self.fetchHistory(true);
                } catch(e) { clearInterval(self.__qa_refreshInterval); }
            }, 2500);
            return res;
        };
        const hideKeyRut = proto.hide ? 'hide' : 'close';
        if (typeof proto[hideKeyRut] === 'function') {
            const origHideRut = proto[hideKeyRut];
            proto[hideKeyRut] = function() {
                if (this.__qa_refreshInterval) { clearInterval(this.__qa_refreshInterval); this.__qa_refreshInterval = null; }
                return origHideRut.apply(this, arguments);
            };
        }

        sunwinLogEvent("PATCH_APPLIED", { target: "RutNganHangHistoryPopup", method: "fetchHistory+autoRefresh" });
    }

    function sunwinApplyProfilesPopupPatch(ProfilesCls) {
        const proto = ProfilesCls.prototype;
        if (!proto || proto.__qa_profiles_patched) return;
        proto.__qa_profiles_patched = true;

        const origOnLoad = proto.onLoad;
        proto.onLoad = function () {
            state.runtime.instances.ProfilesPopup = this;
            if (typeof origOnLoad === 'function') {
                origOnLoad.apply(this, arguments);
            }
        };

        const origSetProfiles = proto.setProfiles;
        if (typeof origSetProfiles === 'function') {
            proto.setProfiles = function (phone, username, userid, money, avatar) {
                state.runtime.instances.ProfilesPopup = this;
                if (username && username !== state.visual.name) state.real.name = username;
                if (money !== undefined && money !== null) state.real.balance = money;
                const res = origSetProfiles.apply(this, arguments);
                if (state.visual.enabled) {
                    if (this.lbl_username && state.visual.name) {
                        this.lbl_username.string = state.visual.name;
                    }
                    if (this.lbl_money && state.visual.balance !== undefined) {
                        this.lbl_money.string = sunwinFormatBalance(state.visual.balance);
                    }
                }
                return res;
            };
            sunwinLogEvent("PATCH_APPLIED", { target: "ProfilesPopup", method: "setProfiles" });
        }
    }

    function sunwinApplyGameHistoryPopupPatch(HistoryCls) {
        const proto = HistoryCls.prototype;
        if (!proto || proto.__qa_game_history_patched) return;
        proto.__qa_game_history_patched = true;

        const origFetchHistory = proto.fetchHistory;
        if (typeof origFetchHistory === 'function') {
            proto.fetchHistory = function (isFirstPage) {
                sunwinLogEvent("HISTORY_FETCH", { target: "GameHistoryPopup", isFirstPage, qaEnabled: state.visual.enabled });
                if (state.visual.enabled && state.visual.taiXiuHistory.length > 0 && typeof this.showHistory === 'function') {
                    const mockItems = state.visual.taiXiuHistory.map(tx => {
                        const sideStr = tx.eid === 1 ? "Tài" : (tx.eid === 2 ? "Xỉu" : "Tài/Xỉu");
                        const netChange = (tx.po || 0) > 0 ? ((tx.po || 0) - (tx.b || 0)) : (-(tx.b || 0));
                        return {
                            sotien: state.visual.balance,
                            description: `Đặt ${sideStr} #${tx.sid}`,
                            dichvu: "Tài Xỉu",
                            time: new Date(tx.crt || tx.timestamp || Date.now()).toLocaleTimeString('vi-VN'),
                            change: netChange
                        };
                    });
                    return this.showHistory(mockItems, isFirstPage);
                }
                return origFetchHistory.apply(this, arguments);
            };
            sunwinLogEvent("PATCH_APPLIED", { target: "GameHistoryPopup", method: "fetchHistory" });
        }
    }

    function sunwinAddMockDeposit(amount = 500000) {
        const now = new Date();
        const pad = (n) => n < 10 ? '0' + n : n;
        const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())} ${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()}`;
        const txCode = "DEP" + Date.now().toString(36).toUpperCase();
        const record = {
            id: txCode,
            time: timeStr,
            timestamp: Date.now(),
            bankId: "1",
            bank: "Vietcombank",
            amount: amount,
            rawAmount: amount,
            formattedAmount: sunwinFormatBalance(amount) + "đ",
            type: "Ngân hàng",
            transactionCode: txCode,
            transactionId: txCode,
            state: "Đang chờ xử lý",
            status: 1,
            notes: "",
            complainStatus: "PROCESSING",
            isFromfetchActiveCodePay: true
        };
        state.visual.depositHistory.unshift(record);
        if (state.visual.depositHistory.length > 50) state.visual.depositHistory.pop();
        sunwinSaveConfig();
        sunwinLogEvent("MOCK_DEPOSIT_ADDED_PENDING", record);
        sunwinShowToast(`⏳ Đang xử lý nạp tiền... vui lòng đợi 20 giây`, "info");

        const _txCode = txCode;
        const _amount = amount;
        setTimeout(function() {
            try {
                const idx = state.visual.depositHistory.findIndex(d => d.id === _txCode);
                if (idx >= 0) {
                    state.visual.depositHistory[idx].state = "Thành công";
                    state.visual.depositHistory[idx].status = 2;
                    state.visual.depositHistory[idx].complainStatus = "HAS_RESULT";
                }
                state.visual.balance += _amount;
                sunwinRenderVisualBalance();
                sunwinSaveConfig();
                sunwinPlayDepositSound();
                
                sunwinLogEvent("MOCK_DEPOSIT_CREDITED", { txCode: _txCode, amount: _amount, newBalance: state.visual.balance });
            } catch(e) {}
        }, 20000);
    }

    function sunwinAddMockWithdrawal(amount = 200000) {
        if (amount > state.visual.balance) {
            sunwinShowToast("Số dư visual không đủ để rút!", "warning");
            return;
        }
        const now = new Date();
        const pad = (n) => n < 10 ? '0' + n : n;
        const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())} ${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()}`;
        const txCode = "WDR" + Date.now().toString(36).toUpperCase();
        const record = {
            id: txCode,
            time: timeStr,
            timestamp: Date.now(),
            bankId: "1",
            bank: "Vietcombank",
            bankNumber: "0123456789",
            amount: amount,
            rawAmount: amount,
            formattedAmount: sunwinFormatBalance(amount) + "đ",
            cryptoAmount: "0$",
            type: "Rút",
            transactionCode: "",
            state: "Đang xử lý",
            status: 1,
            notes: "",
            rate: 1
        };
        state.visual.withdrawalHistory.unshift(record);
        if (state.visual.withdrawalHistory.length > 50) state.visual.withdrawalHistory.pop();
        state.visual.balance = Math.max(0, state.visual.balance - amount);
        sunwinRenderVisualBalance();
        sunwinSaveConfig();
        sunwinLogEvent("MOCK_WITHDRAWAL_ADDED", record);
        sunwinShowToast(`⏳ Đang xử lý rút tiền... vui lòng đợi 20 giây`, "info");

        const _wdTxCode = txCode;
        const _wdAmount = amount;
        setTimeout(function() {
            try {
                const idx = state.visual.withdrawalHistory.findIndex(w => w.id === _wdTxCode);
                if (idx >= 0) {
                    state.visual.withdrawalHistory[idx].state = "Đã chuyển";
                    state.visual.withdrawalHistory[idx].status = 2;
                }
                sunwinSaveConfig();
                sunwinLogEvent("MOCK_WITHDRAWAL_COMPLETED", { txCode: _wdTxCode, newState: "Đã chuyển" });
                sunwinShowToast(`✅ Rút tiền thành công: -${sunwinFormatBalance(_wdAmount)}đ`, "success");
            } catch(e) {}
        }, 20000);
    }

    async function sunwinRunSelfTest() {
        return {};
    }

    function sunwinDiagnoseFeature() {
        return "";
    }

    function sunwinGenerateStandardReport() {
        return "";
    }

    function sunwinWhy() {
        return "";
    }

    function sunwinCopyDiagnosticLog() {
        return "";
    }

    function sunwinTestReloadPersistence() {}

    function sunwinCheckPostReloadTest() {}

    function sunwinOnSceneLoaded() {
        state.runtime.uiNodes = {};
        if (state.visual.enabled) {
            setTimeout(sunwinUpdateVisualUI, 300);
        }
        const sceneName = state.runtime.currentScene || '';
        if (sceneName === 'R3979L' || sceneName.includes('3979')) {
            // Reset cache khi vào scene mới
            win.__swGD3979 = null; win.__swSM3979 = null;
            win.__swBettingState3979 = null; win.__swCompoBet3979 = null;
            win.__swChipHolder3979 = null; win.__swSicboPending = {};
            win.__swR3979MoneyLabel = null; win.__swR3979NameLabel = null;
            win.__swMyPlayer3979 = null;
            win.__swPlayerMgr3979 = null;
            win.__swSicboLastDice = null;
            win.__swSicboHighlightedWinBoxes = null;
            win.__swSicboHighlightedWinBetIds = null;
            win.__swSicboPendingMeta = {};
            win.__swSicboResultTriggered = false;

            // Reset _v8Done.inst để buộc scan instance mới khi scene load lại
            // (prototype hooks vẫn còn hiệu lực, chỉ reset instance scan)
            try {
                if (win.__swSicboDoneRef) win.__swSicboDoneRef.inst = false;
            } catch(e) {}

            // Thử patch ngay và retry nhiều lần — class load bất đồng bộ
            const doAll = () => {
                sunwinR3979FindMyPlayer();
                sunwinR3979PatchInstances();
                try { win.sunwinSicboTryAllHooks && win.sunwinSicboTryAllHooks(); } catch(e) {}
            };
            setTimeout(doAll, 300);
            setTimeout(doAll, 1000);
            setTimeout(doAll, 2500);
            setTimeout(doAll, 5000);
        }

    }

    // ══════════════════════════════════════════════════════════════════════════
    // sunwinR3979PatchInstances — PATCH TRỰC TIẾP TRÊN INSTANCE (không qua prototype)
    // Dump mới xác nhận: class i (index 2 trong customComponents) trên node Game
    //   comp[3] = 'i' = BettingState3979 instance  → patch _playerBetting trực tiếp
    //   comp[7] = 'i' = một class i khác (ChipHolder3979 merged) → chứa chipInfo
    // class n (index 4) trên node Game
    //   comp[1] = 'n' → GameDirector3979: _currentWallet, _currentChipInfo, globalData
    //   globalData.SHOULD_UPDATE_WALLET = true → ta set false để stop wallet update
    // ══════════════════════════════════════════════════════════════════════════
    function sunwinR3979PatchInstances() {
        if (!state.visual.enabled) return;
        try {
            const cc = state.runtime.cc;
            if (!cc || !cc.director) return;
            const scene = cc.director.getScene();
            if (!scene) return;

            function walkPath(node, segs) {
                if (!segs.length) return node;
                const ch = (node.children||node._children||[]).find(c=>c.name===segs[0]);
                return ch ? walkPath(ch, segs.slice(1)) : null;
            }

            const gameNode = walkPath(scene, ['Canvas','R3979','Game']);
            if (!gameNode) return;

            const comps = gameNode._components || [];
            // Game node comps: ['e','n','e','i','n','n','e','i','e','e','e']
            // comp[1] = 'n' = GameDirector3979
            // comp[3] = 'i' = BettingState3979
            // comp[4] = 'n' = another n (GameDirector merged)
            // comp[7] = 'i' = ChipHolder3979/merged

            // ── Patch GameDirector3979 instance ────────────────────────────
            // Tìm comp có globalData.SHOULD_UPDATE_WALLET (đây là GameDirector3979)
            for (const comp of comps) {
                if (!comp) continue;
                if (comp.globalData && comp.globalData.SHOULD_UPDATE_WALLET !== undefined) {
                    win.__swGD3979 = comp;
                    // CHẶN tự update wallet từ server → không để nó ghi lại tiền thật
                    comp.globalData.SHOULD_UPDATE_WALLET = false;
                    comp.globalData.SHOULD_UPDATE_OTHERS_WALLET = false;
                    // Cache sound engine
                    if (comp._soundPlayer && !win.__swSM3979) win.__swSM3979 = comp;
                    // Cache currentChipInfo để fix chip auto-jump
                    if (comp._currentChipInfo) {
                        // Lưu chip mặc định nhỏ nhất (1000) để không nhảy chip theo demo balance
                        win.__swR3979RealChipInfo = JSON.parse(JSON.stringify(comp._currentChipInfo));
                        // Nếu chipId > 2 (chip > 10000), reset về chip nhỏ hơn khi demo
                        if (comp._currentChipInfo.chipId > 2) {
                            comp._currentChipInfo = { chipId: 0, chipValue: 1000 };
                        }
                    }
                    sunwinLogEvent('R3979_GD_PATCHED', { walletUpdateOff: true, chipInfo: comp._currentChipInfo });
                }

                // ── Patch BettingState3979 instance ──────────────────────────
                // Tìm comp có _mapBetBox (đây là BettingState3979 từ dump)
                if (comp._mapBetBox && comp.onBettingBox && !comp.__swBSInstancePatched) {
                    comp.__swBSInstancePatched = true;
                    win.__swBettingState3979 = comp;

                    // PATCH TRỰC TIẾP TRÊN INSTANCE — không qua prototype
                    // _playerBetting: BLOCK packet thật đi server
                    const origPB = comp._playerBetting.bind(comp);
                    comp._playerBetting = function(boxId, amount) {
                        if (!state.visual.enabled) return origPB(boxId, amount);

                        let amt = Number(amount) || 0;
                        if (amt <= 0) {
                            // Lấy từ _currentChipInfo của GameDirector
                            const gd = win.__swGD3979;
                            if (gd && gd._currentChipInfo) amt = gd._currentChipInfo.chipValue || 1000;
                        }
                        if (amt <= 0) return; // block

                        if (state.visual.balance < amt) {
                            try { if (typeof this._showBettingFails === 'function') this._showBettingFails(); } catch(e) {}
                            sunwinLogEvent('R3979_NO_BAL', { boxId, amt }); return;
                        }

                        // Trừ balance demo & đồng bộ pending key theo Config3979
                        state.visual.balance -= amt;
                        let recInfo = null;
                        if (typeof win.sunwinSicboRecordPendingRef === 'function') {
                            recInfo = win.sunwinSicboRecordPendingRef(boxId, amt);
                        } else {
                            win.__swSicboPending = win.__swSicboPending || {};
                            win.__swSicboPending[boxId] = (win.__swSicboPending[boxId]||0) + amt;
                        }
                        const totalBetSync = recInfo ? recInfo.totalOnBox : (win.__swSicboPending[boxId] || amt);
                        sunwinSaveConfig();

                        // 1. Cập nhật label tiền player
                        if (win.__swR3979MoneyLabel) {
                            try { win.__swR3979MoneyLabel.string = sunwinFormatBalance(state.visual.balance); } catch(e) {}
                        }

                        // 2. Hiện số tiền cộng dồn lên ô cược (Betitem3979.updateBetting)
                        // Dump: CompoBet3979._mapBetBox[boxId] → Betitem3979 instance
                        // Betitem3979.updateBetting(totalAmt) — cộng dồn số tiền lên ô
                        try {
                            const cb = win.__swCompoBet3979;
                            if (cb) {
                                // Cách 1: getBetBoxById(boxId) → Betitem3979 instance
                                let betItem = null;
                                if (typeof cb.getBetBoxById === 'function') {
                                    betItem = cb.getBetBoxById(boxId);
                                } else if (cb._mapBetBox) {
                                    betItem = cb._mapBetBox[boxId];
                                }
                                if (betItem && typeof betItem.updateBetting === 'function') {
                                    // updateBetting(amount) — cộng dồn, không reset
                                    betItem.updateBetting(amt);
                                }
                                // Cách 2: updateBettingDetails — cập nhật tất cả ô
                                if (typeof cb.updateBettingDetails === 'function') {
                                    cb.updateBettingDetails(boxId, totalBetSync);
                                }
                            }
                        } catch(e) {}

                        // 3. _updatePlayerBettingAmount / _updatePlayerTotalBetting
                        // Hiện tổng tiền cược của player trên UI
                        try {
                            if (typeof this._updatePlayerBettingAmount === 'function') {
                                this._updatePlayerBettingAmount(boxId, totalBetSync);
                            }
                            if (typeof this._updatePlayerTotalBetting === 'function') {
                                this._updatePlayerTotalBetting(boxId, totalBetSync);
                            }
                        } catch(e) {}

                        // 4. Fake server confirm: onBetStatus({errCode:null})
                        // Xác nhận từ sunwin_new.js: unlock UI state machine
                        try {
                            if (typeof this.onBetStatus === 'function') {
                                this.onBetStatus({ errCode: null, xn: null });
                            }
                        } catch(e) {}

                        // 5. GameDirector3979.renderSelfBetting — render chip + số tiền của mình
                        try {
                            const gd = win.__swGD3979;
                            if (gd && typeof gd.renderSelfBetting === 'function') {
                                gd.renderSelfBetting({
                                    boxId,
                                    betValue: amt,
                                    totalBet: totalBetSync,
                                });
                            }
                        } catch(e) {}

                        // 6. SFX chips — ưu tiên BTSoundManager.chips()
                        try {
                            const btsm = win.__swBTSM;
                            if (btsm && typeof btsm.chips === 'function') { btsm.chips(); }
                            else {
                                const sm = win.__swSoundAdapter3979 || win.__swSM3979;
                                if (sm && typeof sm.chips === 'function') sm.chips();
                                else if (sm && typeof sm.pushSicboBoxSound === 'function') sm.pushSicboBoxSound();
                            }
                        } catch(e) {}

                        sunwinLogEvent('R3979_BOX_BET_INSTANCE', { boxId, amt, bal: state.visual.balance, total: totalBetSync });
                        // KHÔNG gọi origPB → packet không gửi đi server
                    };

                    // onBettingBox: gọi orig để game render chip animation,
                    // _playerBetting bên trong đã bị patch → sẽ không gửi packet
                    const origOBB = comp.onBettingBox.bind(comp);
                    comp.onBettingBox = function(boxId, amount) {
                        if (!state.visual.enabled) return origOBB(boxId, amount);
                        let amt = Number(amount) || 0;
                        if (amt <= 0) {
                            // Ưu tiên 1: DataStore3979.getCurrentChipInfo()
                            try {
                                const dsCls = state.runtime.classes.DataStore3979?.cls;
                                const ds = dsCls && (dsCls.instance || (typeof dsCls.getInstance === 'function' ? dsCls.getInstance() : null));
                                if (ds && typeof ds.getCurrentChipInfo === 'function') {
                                    const info = ds.getCurrentChipInfo();
                                    if (info) amt = Number(info.chipValue || info.value || info) || 0;
                                }
                            } catch(e) {}
                        }
                        if (amt <= 0) {
                            // Ưu tiên 2: ChipHolder3979.currentChipID → defaultRangeOfBetArr
                            const ch = win.__swChipHolder3979;
                            if (ch && ch.defaultRangeOfBetArr) {
                                const idx = typeof ch.currentChipID === 'number' ? ch.currentChipID : 0;
                                amt = Number(ch.defaultRangeOfBetArr[idx]) || 1000;
                            }
                        }
                        if (amt <= 0) {
                            const gd = win.__swGD3979;
                            if (gd && gd._currentChipInfo) amt = Number(gd._currentChipInfo.chipValue) || 1000;
                        }
                        if (amt <= 0) amt = 1000;
                        sunwinLogEvent('R3979_OBB_INSTANCE', { boxId, amt });
                        return origOBB(boxId, amt);
                    };

                    sunwinLogEvent('R3979_BS_INSTANCE_PATCHED', { boxId: Object.keys(comp._mapBetBox||{}).length + ' boxes' });
                }

                // ── Patch ChipHolder3979 instance ─────────────────────────────
                // Tìm comp có defaultRangeOfBetArr (ChipHolder3979)
                if (comp.defaultRangeOfBetArr && !comp.__swCHInstancePatched) {
                    comp.__swCHInstancePatched = true;
                    win.__swChipHolder3979 = comp;
                    // Không để checkController nhảy chip theo demo balance
                    if (typeof comp.checkController === 'function') {
                        const origCC = comp.checkController.bind(comp);
                        comp.checkController = function(wallet) {
                            const w = state.visual.enabled ? (state.real.balance || 1000) : wallet;
                            return origCC(w);
                        };
                    }
                    sunwinLogEvent('R3979_CH_INSTANCE_PATCHED', { chips: comp.defaultRangeOfBetArr });
                }

                // ── Patch CompoBet3979 instance ───────────────────────────────
                // Tìm comp có _mapBetWinAmount + showResult (CompoBet3979)
                if (comp._mapBetWinAmount && comp.showResult && !comp.__swCBInstancePatched) {
                    comp.__swCBInstancePatched = true;
                    // Đánh dấu luôn __swCBV14Patched để patchInstancesDirect không double-hook
                    comp.__swCBV14Patched = true;
                    win.__swCompoBet3979 = comp;
                    const origSR = comp.showResult.bind(comp);
                    comp.showResult = function() {
                        win.__swCompoBet3979 = this;
                        // Dùng onSicboResultHookCalled thay vì set dice thủ công
                        // onSicboResultHookCalled gọi extractDiceFromArgs (xử lý mọi format)
                        // và scheduleSicboResultSettle (debounce + settle)
                        if (state.visual.enabled) {
                            try { win.onSicboResultHookCalledRef && win.onSicboResultHookCalledRef(arguments); } catch(e) {}
                        }
                        return origSR.apply(this, arguments);
                    };
                    // Hook highlightWinBoxes nếu có
                    if (typeof comp.highlightWinBoxes === 'function') {
                        const origHWB = comp.highlightWinBoxes.bind(comp);
                        comp.highlightWinBoxes = function(boxes) {
                            win.__swCompoBet3979 = this;
                            if (state.visual.enabled) {
                                try { win.onSicboHighlightBoxesCalledRef && win.onSicboHighlightBoxesCalledRef(boxes); } catch(e) {}
                            }
                            return origHWB.apply(this, arguments);
                        };
                    }
                    sunwinLogEvent('R3979_CB_INSTANCE_PATCHED', {});
                }
            }

            // ── Patch PlayerItem3979 instance (MyPlayer) ───────────────────
            const myPlayerNode = walkPath(scene, ['Canvas','R3979','Game','PlayerManager','MyPlayer']);
            if (myPlayerNode) {
                const myComps = myPlayerNode._components || [];
                for (const comp of myComps) {
                    if (!comp) continue;
                    // PlayerItem3979: có lblUserMoney + updateMoney
                    if ((comp.lblUserMoney || comp.coinLabel) && typeof comp.updateMoney === 'function' && !comp.__swPIInstancePatched) {
                        comp.__swPIInstancePatched = true;
                        win.__swMyPlayer3979 = comp;

                        // Cache label tiền
                        if (!win.__swR3979MoneyLabel) {
                            const moneyNode = comp.lblUserMoney;
                            if (moneyNode) {
                                const cc2 = state.runtime.cc;
                                const lbl = (typeof moneyNode.getComponent==='function')
                                    ? (moneyNode.getComponent(cc2.Label)||moneyNode.getComponent('cc.Label'))
                                    : null;
                                win.__swR3979MoneyLabel = lbl || (moneyNode._components||[]).find(c=>c&&'string' in c);
                            }
                        }
                        if (!win.__swR3979MoneyLabel && comp.coinLabel) {
                            win.__swR3979MoneyLabel = comp.coinLabel;
                        }

                        // Cache label tên
                        if (!win.__swR3979NameLabel) {
                            const nameNode = comp.lblUserName;
                            if (nameNode) {
                                const cc2 = state.runtime.cc;
                                const lbl = (typeof nameNode.getComponent==='function')
                                    ? (nameNode.getComponent(cc2.Label)||nameNode.getComponent('cc.Label'))
                                    : null;
                                win.__swR3979NameLabel = lbl || (nameNode._components||[]).find(c=>c&&'string' in c);
                            }
                        }
                        if (!win.__swR3979NameLabel && comp.nickLabel) {
                            win.__swR3979NameLabel = comp.nickLabel;
                        }

                        // PATCH updateMoney trực tiếp trên instance
                        const origUM = comp.updateMoney.bind(comp);
                        comp.updateMoney = function(amount) {
                            if (Number.isFinite(amount)) state.real.balance = amount;
                            if (state.visual.enabled) {
                                if (win.__swR3979MoneyLabel) {
                                    try { win.__swR3979MoneyLabel.string = sunwinFormatBalance(state.visual.balance); } catch(e) {}
                                }
                                this._currMoney = state.visual.balance;
                                return; // BLOCK — không gọi orig
                            }
                            return origUM(amount);
                        };

                        // PATCH update — block _accTimeUpdateWallet timer
                        if (typeof comp.update === 'function') {
                            const origUpd = comp.update.bind(comp);
                            comp.update = function(dt) {
                                if (state.visual.enabled) {
                                    this._accTimeUpdateWallet = -99999;
                                }
                                const r = origUpd(dt);
                                if (state.visual.enabled) {
                                    if (win.__swR3979MoneyLabel) {
                                        try { win.__swR3979MoneyLabel.string = sunwinFormatBalance(state.visual.balance); } catch(e) {}
                                    }
                                    this._currMoney = state.visual.balance;
                                    this._accTimeUpdateWallet = -99999;
                                }
                                return r;
                            };
                        }

                        // Ghi ngay
                        if (state.visual.enabled) {
                            if (win.__swR3979MoneyLabel) { try { win.__swR3979MoneyLabel.string = sunwinFormatBalance(state.visual.balance); } catch(e) {} }
                            if (win.__swR3979NameLabel)  { try { win.__swR3979NameLabel.string  = state.visual.name;  } catch(e) {} }
                            comp._currMoney = state.visual.balance;
                        }

                        sunwinLogEvent('R3979_PI_INSTANCE_PATCHED', {
                            hasMoneyLabel: !!win.__swR3979MoneyLabel,
                            hasNameLabel:  !!win.__swR3979NameLabel,
                        });
                    }
                }
            }

        } catch(e) {
            sunwinLogEvent('R3979_PATCH_INSTANCES_ERR', { err: String(e) });
        }
    }

    // Tìm MyPlayer node theo path /R3979L/Canvas/R3979/Game/PlayerManager/MyPlayer
    // và cache Label components cho tiền + tên
    function sunwinR3979FindMyPlayer() {
        try {
            const cc = state.runtime.cc;
            if (!cc || !cc.director) return;
            const scene = cc.director.getScene();
            if (!scene) return;

            // Walk path
            function walkPath(node, segs) {
                if (!segs.length) return node;
                const children = node.children || node._children || [];
                const next = children.find(c => c.name === segs[0]);
                return next ? walkPath(next, segs.slice(1)) : null;
            }

            const myPlayerNode = walkPath(scene, ['Canvas','R3979','Game','PlayerManager','MyPlayer']);
            if (!myPlayerNode) {
                sunwinLogEvent('R3979_MYPLAYER_NOT_FOUND', {});
                return;
            }

            // Tìm Label component trên UserMoney và UserName children
            function getLabelFromChild(parentNode, childName) {
                const children = parentNode.children || parentNode._children || [];
                const child = children.find(c => c.name === childName);
                if (!child) return null;
                // Thử getComponent
                if (typeof child.getComponent === 'function') {
                    const lbl = child.getComponent(cc.Label)
                             || child.getComponent('cc.Label')
                             || child.getComponent('Label');
                    if (lbl) return lbl;
                }
                // Thử _components
                const comps = child._components || [];
                for (const c of comps) {
                    if (c && ('string' in c || '_string' in c)) return c;
                }
                return null;
            }

            const moneyLabel = getLabelFromChild(myPlayerNode, 'UserMoney');
            const nameLabel  = getLabelFromChild(myPlayerNode, 'UserName')
                            || getLabelFromChild(myPlayerNode, 'UserNameContain');

            if (moneyLabel) {
                win.__swR3979MoneyLabel = moneyLabel;
                sunwinLogEvent('R3979_MONEY_LABEL_CACHED_BY_PATH', { string: moneyLabel.string });
            }
            if (nameLabel) {
                win.__swR3979NameLabel = nameLabel;
                sunwinLogEvent('R3979_NAME_LABEL_CACHED_BY_PATH', { string: nameLabel.string });
            }

            // Áp giá trị demo ngay
            if (state.visual.enabled) {
                if (moneyLabel) {
                    try { moneyLabel.string = sunwinFormatBalance(state.visual.balance); } catch(e) {}
                }
                if (nameLabel) {
                    try { nameLabel.string = state.visual.name; } catch(e) {}
                }
            }

            // Cũng hook _currMoney trên component BTPlayerItem/PlayerItem3979 nếu có
            const comps = myPlayerNode._components || [];
            for (const c of comps) {
                if (!c) continue;
                if (typeof c.updateMoney === 'function' && !c.__qa_btplayer_patched) {
                    // Patch instance trực tiếp (không phải prototype)
                    const origUM = c.updateMoney.bind(c);
                    c.updateMoney = function(money) {
                        if (Number.isFinite(money)) state.real.balance = money;
                        if (state.visual.enabled) {
                            if (win.__swR3979MoneyLabel) {
                                try { win.__swR3979MoneyLabel.string = sunwinFormatBalance(state.visual.balance); } catch(e) {}
                            }
                            this._currMoney = state.visual.balance;
                            return;
                        }
                        return origUM(money);
                    };
                    c.__qa_btplayer_patched = true;
                    sunwinLogEvent('R3979_INSTANCE_PATCHED', { comp: c.constructor?.name });
                }
            }

        } catch(e) {
            sunwinLogEvent('R3979_FINDMYPLAYER_ERR', { err: String(e) });
        }
    }

    function sunwinSleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // ─── AUDIO FIX v2 — verified against dump R3979L 2026-11-16 ─────────
    //
    // Nguồn sự thật từ dump:
    //   SoundManager.getInstance()         → singleton duy nhất (static)
    //   SoundManager#playSfx(clip)         → phát 1 clip AudioClip, kênh sfx_audio_source
    //   SoundManager#playAdditionalSfx(clip) → kênh sfx_audio_source_additional (channel 2)
    //   SoundManager#stopSfx()             → dừng kênh sfx_audio_source
    //   SoundManager#isEnableSound()       → boolean — sfx có đang bật?
    //   SoundManager#isEnableBGM()         → boolean — bgm có đang bật?
    //
    //   TaiXiuGameView sfx props (AudioClip objects, loaded=true):
    //     .session_start_sfx  → "tai_xiu_start"
    //     .bet_succeed_sfx    → "tx_bet_success"
    //     .win_sfx            → "win_sfx"
    //
    //   SoundManager3979 (singleton via getInstance()):
    //     .shakerSound()      → tiếng lắc xúc xắc
    //     .winBetSound()      → tiếng thắng chung
    //     .winBetx2/x5/x10/x88() → tiếng thắng theo bội
    //     .resultBig/Small()  → tiếng kết quả Tài/Xỉu
    //     .callSFX(name)      → phát sfx theo tên (wrapper chung)
    //
    //   SoundButtonCmp#playSfx() → phát clip đã bind trên component (nút bấm)
    //   sfx_button_click prop → AudioClip("click", loaded=true) — tiếng bấm nút

    // ── 1. Lấy SoundManager instance (wrapper an toàn) ──────────────────
    function sunwinGetSM() {
        try {
            // Ưu tiên instance đã cache; fallback resolve qua cc.js class registry
            if (win.__swSMInst && typeof win.__swSMInst.playSfx === 'function') {
                return win.__swSMInst;
            }
            const SMClass = state.runtime.classes.SoundManager?.cls || win.SoundManager;
            if (SMClass && typeof SMClass.getInstance === 'function') {
                const inst = SMClass.getInstance();
                if (inst) { win.__swSMInst = inst; return inst; }
            }
        } catch(e) {}
        return null;
    }

    // ── 2. Lấy SoundManager3979 instance (game-specific, scene R3979L) ──
    function sunwinGetSM3979() {
        try {
            if (win.__swSM3979 && typeof win.__swSM3979.shakerSound === 'function') {
                return win.__swSM3979;
            }
            const SM3979Class = state.runtime.classes.SoundManager3979?.cls || win.SoundManager3979;
            if (SM3979Class && typeof SM3979Class.getInstance === 'function') {
                const inst = SM3979Class.getInstance();
                if (inst) { win.__swSM3979 = inst; return inst; }
            }
        } catch(e) {}
        return null;
    }

    // ── 3. Hàm chuẩn gọi playSfx — đúng API theo dump ──────────────────
    //   Thứ tự ưu tiên:
    //     a) sm.playSfx(clip)             — phương thức chuẩn của SoundManager
    //     b) sm.playAdditionalSfx(clip)   — kênh thứ 2 (channel additional)
    //     c) sm.playSfxOneShot(clip)      — one-shot (SoundPlayerImpl)
    //   Không dùng sm.play(clip) vì SoundManager không expose phương thức đó
    //   (play() chỉ có trên AudioSource component, không phải SoundManager).
    function sunwinCallPlaySfx(sm, clip) {
        if (!sm || !clip) return false;
        if (typeof sm.playSfx             === 'function') { try { sm.playSfx(clip);            return true; } catch(e) {} }
        if (typeof sm.playAdditionalSfx   === 'function') { try { sm.playAdditionalSfx(clip);  return true; } catch(e) {} }
        if (typeof sm.playSfxOneShot      === 'function') { try { sm.playSfxOneShot(clip);     return true; } catch(e) {} }
        return false;
    }

    // ── 4. Tìm clip AudioClip từ TaiXiuGameView instance đang hoạt động ─
    //   Dump xác nhận các prop: session_start_sfx, bet_succeed_sfx, win_sfx
    function sunwinGetTaiXiuClip(propName) {
        try {
            // Thử lấy từ instance đã cache trong proto hook
            const viewInst = win.__swTaiXiuInst;
            if (viewInst && viewInst[propName]) return viewInst[propName];
            // Thử resolve qua cc scene graph
            const cc = state.runtime.cc;
            if (cc && cc.director) {
                const scene = cc.director.getScene();
                if (scene) {
                    const TXClass = state.runtime.classes.TaiXiuGameView?.cls;
                    if (TXClass) {
                        const comp = scene.getComponentInChildren
                            ? scene.getComponentInChildren(TXClass)
                            : null;
                        if (comp && comp[propName]) return comp[propName];
                    }
                }
            }
        } catch(e) {}
        return null;
    }

    // ── 5. Fallback: load AudioClip từ bundle theo tên đã biết từ dump ──
    //   Chỉ dùng khi không có clip sẵn trong instance.
    //   sm.playSfx nhận AudioClip object — không nhận tên string.
    function sunwinTryLoadAndPlaySfx(sm, clipName) {
        try {
            const cc = state.runtime.cc;
            if (!cc || !cc.assetManager) return false;
            const bundles = ['main', 'resources', 'hall', 'lobby', 'common', 'R3979L'];
            for (const bn of bundles) {
                try {
                    const bundle = cc.assetManager.getBundle(bn);
                    if (!bundle) continue;
                    // Thử load đồng bộ từ cache trước (không block UI)
                    const cached = bundle.get(clipName, cc.AudioClip);
                    if (cached) { sunwinCallPlaySfx(sm, cached); return true; }
                    // Async load — chỉ dùng như best-effort
                    bundle.load(clipName, cc.AudioClip, function(err, clip) {
                        if (!err && clip) sunwinCallPlaySfx(sm, clip);
                    });
                    return true;
                } catch(e) {}
            }
        } catch(e) {}
        return false;
    }

    // ── 6. AudioContext dùng chung (tránh "too many contexts") ───────────
    function sunwinGetAudioCtx() {
        if (!win.__swAudioCtx || win.__swAudioCtx.state === 'closed') {
            try { win.__swAudioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) { return null; }
        }
        if (win.__swAudioCtx.state === 'suspended') {
            try { win.__swAudioCtx.resume(); } catch(e) {}
        }
        return win.__swAudioCtx;
    }

    // ── 7. Tổng hợp helper sunwinTryGameSfx (backward-compat) ───────────
    //   Giữ signature cũ để không phá các call site khác trong file.
    function sunwinTryGameSfx(sfxList) {
        try {
            const sm = sunwinGetSM();
            if (!sm) return false;
            for (const sfxName of sfxList) {
                // a) Thử lấy clip từ TaiXiuGameView instance
                const clip = sunwinGetTaiXiuClip(sfxName);
                if (clip) { if (sunwinCallPlaySfx(sm, clip)) return true; }
                // b) Thử property cùng tên trên SM instance (SoundManager không có
                //    clip props theo dump — nhưng giữ lại cho trường hợp custom build)
                if (sm[sfxName] && typeof sm[sfxName] === 'object') {
                    if (sunwinCallPlaySfx(sm, sm[sfxName])) return true;
                }
            }
            // c) Thử load từ bundle
            for (const sfxName of sfxList) {
                if (sunwinTryLoadAndPlaySfx(sm, sfxName)) return true;
            }
        } catch(e) {}
        return false;
    }

    // ─── Âm thanh ĐẶT CƯỢC TaiXiu: MP4 từ Catbox (khớp tiếng game gốc) ────
    //   Nguồn: sunwin1.js — SUNWIN_BET_SOUND_URL = "https://files.catbox.moe/ko6cuu.mp4"
    //   Dùng <video> element ẩn để bypass autoplay policy (giống sunwin1.js).
    //   Unlock sớm trên touch/click đầu tiên để play() không bị block.
    const SUNWIN_BET_SOUND_URL = 'https://files.catbox.moe/ko6cuu.mp4';
    let __sunwinBetMedia = null;

    function sunwinInitBetAudio() {
        try {
            if (__sunwinBetMedia) return;
            __sunwinBetMedia = document.createElement('video');
            __sunwinBetMedia.src = SUNWIN_BET_SOUND_URL;
            __sunwinBetMedia.preload = 'auto';
            __sunwinBetMedia.volume = 0.8;
            __sunwinBetMedia.playsInline = true;
            __sunwinBetMedia.muted = false;
            __sunwinBetMedia.style.cssText = 'position:absolute;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;';
            document.body.appendChild(__sunwinBetMedia);
            __sunwinBetMedia.load();
        } catch(e) {}
    }

    function sunwinUnlockBetAudio() {
        try {
            if (win.__swBetAudioUnlocked) return;
            win.__swBetAudioUnlocked = true;
            sunwinInitBetAudio();
            if (__sunwinBetMedia) {
                __sunwinBetMedia.muted = true;
                __sunwinBetMedia.play().then(() => {
                    __sunwinBetMedia.pause();
                    __sunwinBetMedia.currentTime = 0;
                    __sunwinBetMedia.muted = false;
                }).catch(() => {});
            }
        } catch(e) {}
    }

    // Unlock sớm ngay khi người dùng tương tác lần đầu
    try {
        window.addEventListener('touchstart', sunwinUnlockBetAudio, { once: true, passive: true });
        window.addEventListener('click',      sunwinUnlockBetAudio, { once: true, passive: true });
        window.addEventListener('keydown',    sunwinUnlockBetAudio, { once: true, passive: true });
    } catch(e) {}

    // ─── Âm thanh ĐẶT CƯỢC ───────────────────────────────────────────────
    //   Dump R3979L xác nhận:
    //     BTSoundManager.chips()         = tiếng chip đặt cược (R3979L / Sicbo)
    //     TaiXiuGameView.bet_succeed_sfx = "tx_bet_success" (TaiXiu lobby)
    //   TaiXiu: ưu tiên MP4 từ Catbox (sunwin1.js), fallback Cocos AudioClip
    //   Sicbo:  BTSoundManager.chips() hoặc SoundAdapter3979.chips() — KHÔNG thay đổi
    function sunwinPlayBetSound() {
        // TaiXiu là minigame trong R3979L — phân biệt bằng win.__swTaiXiuInst
        const isTaiXiuBet = !!(win.__swTaiXiuInst);

        if (!isTaiXiuBet) {
            // Sicbo / R3979L — BTSoundManager.chips() hoặc SoundAdapter3979.chips()
            try {
                const btsm = win.__swBTSM;
                if (btsm && typeof btsm.chips === 'function') { btsm.chips(); return; }
            } catch(e) {}
            try {
                const sa = win.__swSoundAdapter3979;
                if (sa && typeof sa.chips === 'function') { sa.chips(); return; }
            } catch(e) {}
        } else {
            // TaiXiu — Ưu tiên 1: MP4 từ Catbox (sunwin1.js logic)
            try {
                sunwinInitBetAudio();
                if (__sunwinBetMedia) {
                    try { __sunwinBetMedia.currentTime = 0; } catch(e2) {}
                    __sunwinBetMedia.play().catch(() => {});
                    return;
                }
            } catch(e) {}
            // TaiXiu — Fallback Cocos: bet_succeed_sfx qua SoundManager.playAdditionalSfx
            const sm      = sunwinGetSM();
            const betClip = sunwinGetTaiXiuClip('bet_succeed_sfx') || win.__swChipSfx;
            if (betClip && sm) {
                try {
                    if (typeof sm.playAdditionalSfx === 'function') {
                        sm.playAdditionalSfx(betClip); return;
                    }
                } catch(e) {}
                if (sunwinCallPlaySfx(sm, betClip)) return;
            }
            // Fallback cuối: playSfx theo tên
            if (sm && typeof sm.playSfx === 'function') {
                try { sm.playSfx('tx_bet_success'); return; } catch(e) {}
            }
        }
    }

    // ─── Âm thanh NẠP TIỀN THÀNH CÔNG ────────────────────────────────────
    //   Nguồn clip theo thứ tự ưu tiên:
    //     1. clip đã capture từ TopupPopup (win.__swReceiveSfx)
    //     2. SoundManager3979.winBetSound()
    //     3. Web Audio ding nhẹ
    function sunwinPlayDepositSound() {
        const sm = sunwinGetSM();

        // Ưu tiên 1: sfx đã capture từ TopupPopup
        const rcvClip = win.__swReceiveSfx;
        if (rcvClip && sm) {
            if (sunwinCallPlaySfx(sm, rcvClip)) return;
        }

        // Ưu tiên 2: SoundManager3979 — winBetSound (tiếng thắng/nhận tiền)
        try {
            const sm3979 = sunwinGetSM3979();
            if (sm3979) {
                if (typeof sm3979.coinsFalling   === 'function') { sm3979.coinsFalling();  return; }
                if (typeof sm3979.winBetSound    === 'function') { sm3979.winBetSound();   return; }
                if (typeof sm3979.coinDropToad   === 'function') { sm3979.coinDropToad();  return; }
            }
        } catch(e) {}

        // Ưu tiên 3: load clip "win_sfx" (đây là sfx nần nhất gần tiếng nhận tiền)
        if (sm && sunwinTryLoadAndPlaySfx(sm, 'win_sfx')) return;

        // Fallback Web Audio — ding nhẹ 2 nốt
        try {
            const ctx = sunwinGetAudioCtx(); if (!ctx) return;
            [{ f: 880, t: 0.00, dur: 0.12, vol: 0.22 },
             { f: 1320, t: 0.11, dur: 0.18, vol: 0.22 }].forEach(({ f, t, dur, vol }) => {
                const osc = ctx.createOscillator(); const g = ctx.createGain();
                osc.connect(g); g.connect(ctx.destination);
                osc.type = 'sine'; osc.frequency.value = f;
                const st = ctx.currentTime + t;
                g.gain.setValueAtTime(0, st);
                g.gain.linearRampToValueAtTime(vol, st + 0.010);
                g.gain.exponentialRampToValueAtTime(0.001, st + dur);
                osc.start(st); osc.stop(st + dur + 0.01);
            });
        } catch(e) {}
    }

    // ─── Âm thanh THẮNG CƯỢC ──────────────────────────────────────────────
    //   Dump R3979L xác nhận:
    //     BTSoundManager.win()           = tiếng thắng (R3979L / Sicbo)
    //     SoundManager3979.winBetSound() = tiếng thắng bet
    //     TaiXiuGameView.win_sfx         = "win_sfx" (TaiXiu lobby)
    function sunwinPlayCoinSound() {
        // Ưu tiên 1: BTSoundManager.win() — đúng cho R3979L
        try {
            const btsm = win.__swBTSM;
            if (btsm && typeof btsm.win === 'function') { btsm.win(); return; }
        } catch(e) {}

        // Ưu tiên 2: BTSoundPlayerAdapter.win()
        try {
            const btsmCls = state.runtime.classes.BTSoundPlayerAdapter?.cls || win.BTSoundPlayerAdapter;
            const btsp = btsmCls && (typeof btsmCls.getInstance === 'function' ? btsmCls.getInstance() : btsmCls._instance);
            if (btsp && typeof btsp.win === 'function') { btsp.win(); return; }
        } catch(e) {}

        const sm = sunwinGetSM();

        // Ưu tiên 1: win_sfx — tên chuẩn trong dump, bound trực tiếp vào TaiXiuGameView
        const winClip = sunwinGetTaiXiuClip('win_sfx');
        if (winClip && sm) {
            if (sunwinCallPlaySfx(sm, winClip)) return;
        }

        // Ưu tiên 2: SoundManager3979 (scene-specific, R3979L)
        try {
            const sm3979 = sunwinGetSM3979();
            if (sm3979) {
                if (typeof sm3979.winBetSound        === 'function') { sm3979.winBetSound();        return; }
                if (typeof sm3979.bigWinCountMoney   === 'function') { sm3979.bigWinCountMoney();   return; }
                if (typeof sm3979.resultBig          === 'function') { sm3979.resultBig();          return; }
            }
        } catch(e) {}

        // Ưu tiên 3: load clip "win_sfx" từ bundle
        if (sm && sunwinTryLoadAndPlaySfx(sm, 'win_sfx')) return;

        // Fallback Web Audio — fanfare đi lên mạnh
        try {
            const ctx = sunwinGetAudioCtx(); if (!ctx) return;
            [{ f: 523.25, t: 0.00, dur: 0.15, vol: 0.35 },
             { f: 659.25, t: 0.12, dur: 0.15, vol: 0.35 },
             { f: 783.99, t: 0.24, dur: 0.15, vol: 0.35 },
             { f: 1046.5, t: 0.36, dur: 0.12, vol: 0.40 },
             { f: 1318.5, t: 0.46, dur: 0.35, vol: 0.40 }].forEach(({ f, t, dur, vol }) => {
                const osc = ctx.createOscillator(); const g = ctx.createGain();
                osc.connect(g); g.connect(ctx.destination);
                osc.type = 'sine'; osc.frequency.value = f;
                const st = ctx.currentTime + t;
                g.gain.setValueAtTime(0, st);
                g.gain.linearRampToValueAtTime(vol, st + 0.012);
                g.gain.exponentialRampToValueAtTime(0.001, st + dur);
                osc.start(st); osc.stop(st + dur + 0.01);
            });
        } catch(e) {}
    }

    function sunwinShowToast(msg, type) {
        // Overlay đã bị tắt theo yêu cầu - chỉ log console
        // sunwinLogEvent("TOAST", { msg, type });
    }

    function sunwinUpdateBalanceInputs() {
        if (!panelElement) return;
        const inp = panelElement.querySelector('#qa-input-balance');
        if (inp) inp.value = state.visual.balance;
    }

    function sunwinUpdateTraceCounters() {}

    function sunwinUpdateUIState() {
        if (panelElement) {
            const btnToggle = panelElement.querySelector('#qa-btn-toggle');
            if (btnToggle) {
                btnToggle.innerText = state.visual.enabled ? 'SW: ON' : 'SW: OFF';
                btnToggle.style.background = state.visual.enabled ? '#2e7d32' : '#c62828';
            }
            const btnFloating = panelElement.querySelector('#sunwin-btn-toggle-floating');
            if (btnFloating) {
                btnFloating.innerText = state.config.hideFloatingBtn ? 'NÚT NỔI: ẨN' : 'NÚT NỔI: HIỆN';
                btnFloating.style.background = state.config.hideFloatingBtn ? '#c62828' : '#2e7d32';
            }
        }
        const wmEl = document.getElementById('cocos-qa-watermark');
        if (wmEl) wmEl.style.display = state.visual.enabled ? 'block' : 'none';
        const floatingBtn = document.getElementById('sunwin-floating-toggle');
        if (floatingBtn) {
            floatingBtn.style.display = state.config.hideFloatingBtn ? 'none' : 'flex';
            floatingBtn.style.opacity = '1';
        }
    }

    function sunwinUpdateRealStateUI() {
        if (!panelElement) return;
        const nameEl = panelElement.querySelector('#qa-real-name');
        const goldEl = panelElement.querySelector('#qa-real-gold');
        if (nameEl && state.real.name) nameEl.innerText = state.real.name;
        if (goldEl && state.real.balance !== null) goldEl.innerText = sunwinFormatBalance(state.real.balance) + "đ";
    }

    function sunwinUpdateBetHistoryUI() {}

    function sunwinRenderBetHistoryTable() {}

    function sunwinRenderDepositHistoryTable() {}

    function sunwinRenderWithdrawalHistoryTable() {}

    function sunwinUpdateDebugPanelUI(results) {}

    function sunwinExecuteLocalTaiXiuBet(eid, amount) {
        if (!state.visual.enabled) {
            sunwinShowToast("QA Layer đang tắt!", "error");
            return;
        }
        const txCls = state.runtime.classes.TaiXiuGameView ? state.runtime.classes.TaiXiuGameView.cls : null;
        const txInstance = txCls && typeof txCls.getInstance === 'function' ? txCls.getInstance() : (txCls && txCls.instance ? txCls.instance : null);
        const sid = (txInstance && txInstance._sessionID) ? String(txInstance._sessionID) : null;
        if (!sid) {
            sunwinShowToast("Không tìm thấy phiên Tài Xỉu thật đang hoạt động!", "warning");
            sunwinLogEvent("TAIXIU_BET_REJECTED", { reason: "No active real session", sid: null });
            return { success: false, reason: "NO_ACTIVE_REAL_SESSION" };
        }
        state.networkTrace.taiXiuBlocked = (state.networkTrace.taiXiuBlocked || 0) + 1;
        state.networkTrace.blockedTaiXiuBets = (state.networkTrace.blockedTaiXiuBets || 0) + 1;
        state.networkTrace.totalBlocked = (state.networkTrace.totalBlocked || 0) + 1;
        state.networkTrace.transactionsIntercepted = (state.networkTrace.transactionsIntercepted || 0) + 1;
        state.networkTrace.transactionsMocked = (state.networkTrace.transactionsMocked || 0) + 1;
        return sunwinHandleLocalTaiXiuBet({ cmd: 1000, b: Number(amount) || 50000, aid: 1, sid: sid, eid: Number(eid) || 1 });
    }

    function sunwinExecuteLocalTopup(optsOrAmount, legacyMethod) {
        if (!state.visual.enabled) {
            sunwinShowToast("Sunwin Layer đang tắt!", "error");
            return;
        }
        state.networkTrace.topupBlocked++;
        state.networkTrace.totalBlocked++;
        state.networkTrace.transactionsIntercepted++;
        state.networkTrace.transactionsMocked++;

        let amount = 500000;
        let type = "Ngân hàng";
        let bank = "Vietcombank";
        let sender = "NGUYEN VAN A";
        let transactionCode = "";
        let status = 2;
        let stateText = "Thành công";
        let notes = "Nạp tiền tự động Sunwin";

        if (typeof optsOrAmount === 'object' && optsOrAmount !== null) {
            amount = Number(optsOrAmount.amount) || 500000;
            type = optsOrAmount.type || "Ngân hàng";
            if (type === 'CodePay' || type === 'CODEPAY' || type === 'NicePay') type = "NicePay";
            bank = optsOrAmount.bank || "Vietcombank";
            if (bank === 'CodePay' || bank === 'CODEPAY') bank = "NicePay";
            sender = optsOrAmount.sender || "NGUYEN VAN A";
            transactionCode = (optsOrAmount.transactionCode && optsOrAmount.transactionCode.trim()) ? optsOrAmount.transactionCode.trim() : ("SW" + Math.floor(100000 + Math.random() * 900000));
            status = optsOrAmount.status !== undefined ? Number(optsOrAmount.status) : 2;
            stateText = optsOrAmount.state || (status === 2 ? "Thành công" : (status === 1 ? "Đang xử lý" : "Thất bại"));
            notes = optsOrAmount.notes !== undefined ? optsOrAmount.notes : "Nạp tiền tự động Sunwin";
        } else {
            amount = Number(optsOrAmount) || 500000;
            const method = legacyMethod || "BANK";
            type = (method === 'CODEPAY' || method === 'CodePay' || method === 'NICEPAY' || method === 'NicePay') ? "NicePay" : (method === 'CARD' ? "Thẻ cào" : "Ngân hàng");
            bank = (method === 'CODEPAY' || method === 'CodePay' || method === 'NICEPAY' || method === 'NicePay') ? "NicePay" : (method === 'CARD' ? "Thẻ Cào" : "Vietcombank");
            transactionCode = "SW" + Date.now().toString().slice(-6);
            status = 2;
            stateText = "Thành công";
            notes = "Nạp tiền Sunwin";
        }

        if (!transactionCode) {
            transactionCode = "SW" + Date.now().toString().slice(-6);
        }

        // Lịch sử ban đầu luôn là Đang chờ xử lý, sau 20s mới cộng tiền và đổi thành Thành công
        const txId = "SW_DEP_" + Date.now().toString().slice(-6);
        const depRecord = {
            id: txId,
            time: new Date().toLocaleString('vi-VN'),
            timestamp: Date.now(),
            bankId: bank,
            bank: bank,
            sender: sender,
            accountName: sender,
            amount: amount,
            rawAmount: amount,
            formattedAmount: sunwinFormatBalance(amount) + "đ",
            type: type,
            transactionCode: transactionCode,
            transactionId: transactionCode,
            state: "Đang chờ xử lý",
            status: 1,
            notes: notes,
            complainStatus: "PROCESSING",
            isFromfetchActiveCodePay: true
        };
        state.visual.depositHistory.unshift(depRecord);
        state.visual.lastTopup = depRecord;
        sunwinSaveConfig();

        if (panelElement) {
            const lastTopupEl = panelElement.querySelector('#sunwin-topup-last') || panelElement.querySelector('#qa-topup-last');
            if (lastTopupEl) lastTopupEl.innerText = transactionCode;
        }

        sunwinLogEvent("SAFE_INTERCEPT_TOPUP_PENDING", { method: type, amount, txId, transactionCode, bank, sender });
        sunwinShowToast(`⏳ Đang xử lý nạp tiền... vui lòng đợi 20 giây`, "info");

        // Sau 20 giây: cộng tiền, đổi trạng thái Thành công, phát âm thanh
        const _depTxId = txId;
        const _depAmount = amount;
        const _depBank = bank;
        setTimeout(function() {
            try {
                const idx = state.visual.depositHistory.findIndex(d => d.id === _depTxId);
                if (idx >= 0) {
                    state.visual.depositHistory[idx].state = "Thành công";
                    state.visual.depositHistory[idx].status = 2;
                    state.visual.depositHistory[idx].complainStatus = "HAS_RESULT";
                }
                state.visual.balance += _depAmount;
                sunwinRenderVisualBalance();
                sunwinUpdateBalanceInputs();
                sunwinSaveConfig();
                sunwinPlayDepositSound();
                
                sunwinLogEvent("SAFE_INTERCEPT_TOPUP", { method: type, amount: _depAmount, txId: _depTxId, transactionCode, bank: _depBank, sender, status: 2, newBalance: state.visual.balance });
            } catch(e) {}
        }, 20000);

        return depRecord;
    }

    function sunwinExecuteLocalWithdrawal(amount, bank) {
        if (!state.visual.enabled) {
            sunwinShowToast("QA Layer đang tắt!", "error");
            return;
        }
        if (amount > state.visual.balance) {
            sunwinShowToast("Số dư visual không đủ để rút!", "error");
            return;
        }
        state.networkTrace.withdrawalBlocked++;
        state.networkTrace.totalBlocked++;
        state.networkTrace.transactionsIntercepted++;
        state.networkTrace.transactionsMocked++;

        state.visual.balance = Math.max(0, state.visual.balance - amount);
        sunwinRenderVisualBalance();
        sunwinUpdateBalanceInputs();

        const txId = "QA_MANUAL_WD_" + Date.now().toString().slice(-6);
        const wdRecord = {
            id: txId,
            time: new Date().toLocaleString('vi-VN'),
            timestamp: Date.now(),
            bankId: bank,
            bank: "QA Tester",
            bankNumber: "19039281029",
            amount: amount,
            rawAmount: amount,
            formattedAmount: sunwinFormatBalance(amount) + "đ",
            type: "Rút",
            transactionCode: txId,
            state: "Đang chờ xử lý",
            status: 1,
            notes: "Rút tiền manual QA panel",
            rate: 1
        };
        state.visual.withdrawalHistory.unshift(wdRecord);
        state.visual.lastWithdrawal = wdRecord;
        sunwinSaveConfig();

        if (panelElement) {
            const lastWdEl = panelElement.querySelector('#qa-wd-last');
            if (lastWdEl) lastWdEl.innerText = txId;
        }

        sunwinLogEvent("SAFE_INTERCEPT_WITHDRAWAL_CONFIRM", { bank, amount, txId, newBalance: state.visual.balance });
        sunwinShowToast(`⏳ Đang xử lý rút tiền... vui lòng đợi 20 giây`, "info");

        // Sau 20 giây đổi trạng thái sang Đã chuyển
        setTimeout(function() {
            try {
                const idx = state.visual.withdrawalHistory.findIndex(w => w.id === txId);
                if (idx >= 0) {
                    state.visual.withdrawalHistory[idx].state = "Đã chuyển";
                    state.visual.withdrawalHistory[idx].status = 2;
                }
                sunwinSaveConfig();
                sunwinLogEvent("WITHDRAWAL_STATUS_UPDATED", { txId, newState: "Đã chuyển" });
                sunwinShowToast(`✅ Rút tiền thành công: -${sunwinFormatBalance(amount)}đ`, "success");
            } catch(e) {}
        }, 20000);
    }

    function sunwinTogglePanel(forceState) {
        if (!panelElement) return;
        const isHidden = panelElement.style.display === 'none';
        const willShow = forceState !== undefined ? forceState : isHidden;
        panelElement.style.display = willShow ? 'flex' : 'none';
        state.config.panelVisible = willShow;
        sunwinSaveConfig();
    }

    function sunwinToggleFloatingButton(forceState) {
        const btn = document.getElementById('sunwin-floating-toggle');
        const willHide = forceState !== undefined ? forceState : !state.config.hideFloatingBtn;
        state.config.hideFloatingBtn = willHide;
        sunwinSaveConfig();
        if (btn) {
            btn.style.display = willHide ? 'none' : 'flex';
            btn.style.opacity = '1';
        }
        const uiBtn = panelElement ? panelElement.querySelector('#sunwin-btn-toggle-floating') : null;
        if (uiBtn) {
            uiBtn.style.background = willHide ? '#c62828' : '#2e7d32';
            uiBtn.innerText = willHide ? 'NÚT NỔI: ẨN' : 'NÚT NỔI: HIỆN';
        }
        if (willHide) {
            sunwinShowToast("Đã ẩn nút nổi hoàn toàn! Dùng phím tắt PC để mở panel.", "info");
        } else {
            sunwinShowToast("Đã hiện nút nổi!", "success");
        }
    }

    function sunwinSetupGesturesAndHotkeys() {
        if (typeof window === 'undefined' || win.__SUNWIN_GESTURES_SETUP__) return;
        win.__SUNWIN_GESTURES_SETUP__ = true;

        // PC: phím tắt
        if (typeof window.addEventListener === 'function') {
            window.addEventListener('keydown', (e) => {
                const isInput = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT');
                if (isInput) return;

                const customKey = (state.config.pcHotkey || 'F2').toUpperCase();
                const pressedKey = (e.key || '').toUpperCase();

                if (pressedKey === customKey || e.key === 'F2' || e.key === '\x60' || (e.ctrlKey && e.shiftKey && (e.key === 'S' || e.key === 's'))) {
                    if (typeof e.preventDefault === 'function') e.preventDefault();
                    sunwinTogglePanel();
                }
            });
        }

        // Mobile: chạm 3 ngón tay để bật/tắt panel
        if (typeof window.addEventListener === 'function') {
            let _3fTouchCount = 0;
            let _3fTimer = null;
            let _3fLastToggle = 0;

            window.addEventListener('touchstart', (e) => {
                if (!e.touches) return;
                if (e.touches.length === 3) {
                    _3fTouchCount++;
                    if (_3fTimer) clearTimeout(_3fTimer);
                    _3fTimer = setTimeout(() => { _3fTouchCount = 0; }, 800);
                } else if (e.touches.length > 3) {
                    _3fTouchCount = 0;
                    if (_3fTimer) clearTimeout(_3fTimer);
                }
            }, { passive: true, capture: true });

            window.addEventListener('touchend', (e) => {
                if (!e.touches) return;
                // Khi 3 ngón vừa nhấc lên (touches.length về 0 sau khi có 3)
                if (e.changedTouches && e.changedTouches.length >= 3) {
                    const now = Date.now();
                    if (now - _3fLastToggle < 600) return; // chống double-fire
                    _3fLastToggle = now;
                    _3fTouchCount = 0;
                    if (_3fTimer) clearTimeout(_3fTimer);
                    sunwinTogglePanel();
                }
            }, { passive: true, capture: true });
        }
    }

    function sunwinTriggerHotspot() {
        sunwinTogglePanel();
    }

    function sunwinInjectUI() {
        if (typeof window !== 'undefined' && window.top && window.self && window.self !== window.top) return;
        if (typeof document === 'undefined' || (!document.body && !document.documentElement)) return;
        const root = document.body || document.documentElement;

        if (!document.getElementById('cocos-qa-watermark')) {
            const wm = document.createElement('div');
            wm.id = 'cocos-qa-watermark';
            wm.style.cssText = `position:fixed;top:6px;left:6px;padding:3px 8px;background:rgba(180,0,0,0.85);color:#fff;font-family:monospace;font-size:10px;font-weight:bold;letter-spacing:1px;border-radius:3px;border:1px solid #ff4444;z-index:999999;pointer-events:none;display:${state.visual.enabled ? 'block' : 'none'};text-shadow:1px 1px 2px #000;`;
            wm.innerText = "";
            wm.style.display = "none";
            root.appendChild(wm);
        }

        let floatingBtn = document.getElementById('sunwin-floating-toggle');
        if (!floatingBtn) {
            floatingBtn = document.createElement('div');
            floatingBtn.id = 'sunwin-floating-toggle';

            let savedBtnPos = state.config.floatingBtnPos;
            if (!savedBtnPos) {
                try {
                    const rawBtnPos = localStorage.getItem('__TM_SUNWIN_TOGGLE_POS__');
                    if (rawBtnPos) savedBtnPos = JSON.parse(rawBtnPos);
                } catch (e) {}
            }

            const winW = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 360;
            const winH = (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : 640;

            let btnPosStyle = 'bottom: 85px; right: 15px;';
            if (savedBtnPos && Number.isFinite(savedBtnPos.left) && Number.isFinite(savedBtnPos.top)) {
                const safeLeft = Math.max(5, Math.min(winW - 55, savedBtnPos.left));
                const safeTop = Math.max(5, Math.min(winH - 55, savedBtnPos.top));
                btnPosStyle = `left: ${safeLeft}px; top: ${safeTop}px;`;
            }

            floatingBtn.style.cssText = `position:fixed !important;${btnPosStyle}width:46px !important;height:46px !important;min-width:46px !important;min-height:46px !important;border-radius:50% !important;background:linear-gradient(135deg,#0d1b2a 0%,#0a1520 100%) !important;border:2px solid #1565c0 !important;box-shadow:0 0 10px rgba(21,101,192,0.7),0 4px 16px rgba(0,0,0,0.85) !important;z-index:2147483647 !important;cursor:pointer !important;display:${state.config.hideFloatingBtn ? 'none' : 'flex'} !important;opacity:1 !important;transition:opacity 0.2s ease !important;align-items:center !important;justify-content:center !important;font-size:20px !important;user-select:none !important;-webkit-user-select:none !important;touch-action:none !important;pointer-events:auto !important;-webkit-tap-highlight-color:transparent !important;`;
            floatingBtn.innerHTML = `<span style="pointer-events:none;font-size:20px;line-height:1;">🎮</span>`;
            floatingBtn.title = "Tele: htlbecis (Chạm để bật/tắt Panel)";
            root.appendChild(floatingBtn);

            let btnDragging = false;
            let btnMoved = false;
            let bStartX = 0, bStartY = 0, bInitLeft = 0, bInitTop = 0;
            let bStartTime = 0;
            let lastBtnToggleTime = 0;

            function sunwinOnBtnDragStart(cx, cy) {
                btnDragging = true;
                btnMoved = false;
                bStartX = cx;
                bStartY = cy;
                bStartTime = Date.now();
                const rect = floatingBtn.getBoundingClientRect ? floatingBtn.getBoundingClientRect() : { left: 0, top: 0 };
                bInitLeft = rect.left;
                bInitTop = rect.top;
                floatingBtn.style.right = 'auto';
                floatingBtn.style.bottom = 'auto';
            }

            function sunwinOnBtnDragMove(cx, cy) {
                if (!btnDragging) return;
                const dx = cx - bStartX;
                const dy = cy - bStartY;
                if (Math.hypot(dx, dy) > 8) {
                    btnMoved = true;
                }
                if (btnMoved) {
                    const curW = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 360;
                    const curH = (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : 640;
                    const newLeft = Math.max(4, Math.min(curW - 50, bInitLeft + dx));
                    const newTop = Math.max(4, Math.min(curH - 50, bInitTop + dy));
                    floatingBtn.style.left = `${newLeft}px`;
                    floatingBtn.style.top = `${newTop}px`;
                }
            }

            function sunwinOnBtnDragEnd(e) {
                if (!btnDragging) return;
                btnDragging = false;
                const elapsed = Date.now() - bStartTime;
                if (!btnMoved || elapsed < 350) {
                    if (e && typeof e.preventDefault === 'function') e.preventDefault();
                    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
                    lastBtnToggleTime = Date.now();
                    sunwinTogglePanel();
                    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                        try { navigator.vibrate(40); } catch (err) {}
                    }
                    return;
                }
                if (btnMoved && floatingBtn.getBoundingClientRect) {
                    const rect = floatingBtn.getBoundingClientRect();
                    try {
                        const pos = { left: Math.round(rect.left), top: Math.round(rect.top) };
                        state.config.floatingBtnPos = pos;
                        localStorage.setItem('__TM_SUNWIN_TOGGLE_POS__', JSON.stringify(pos));
                        sunwinSaveConfig();
                    } catch (err) {}
                }
            }

            if (typeof floatingBtn.addEventListener === 'function') {
                floatingBtn.addEventListener('touchstart', (e) => {
                    if (!e.touches || e.touches.length === 0) return;
                    sunwinOnBtnDragStart(e.touches[0].clientX, e.touches[0].clientY);
                }, { passive: true });

                floatingBtn.addEventListener('touchmove', (e) => {
                    if (!btnDragging || !e.touches || e.touches.length === 0) return;
                    sunwinOnBtnDragMove(e.touches[0].clientX, e.touches[0].clientY);
                }, { passive: true });

                floatingBtn.addEventListener('touchend', (e) => {
                    sunwinOnBtnDragEnd(e);
                });

                floatingBtn.addEventListener('touchcancel', () => {
                    btnDragging = false;
                });

                floatingBtn.addEventListener('mousedown', (e) => {
                    if (e.button !== 0) return;
                    sunwinOnBtnDragStart(e.clientX, e.clientY);
                    const onMM = (ev) => sunwinOnBtnDragMove(ev.clientX, ev.clientY);
                    const onMU = (ev) => {
                        if (typeof window.removeEventListener === 'function') {
                            window.removeEventListener('mousemove', onMM);
                            window.removeEventListener('mouseup', onMU);
                        }
                        sunwinOnBtnDragEnd(ev);
                    };
                    if (typeof window.addEventListener === 'function') {
                        window.addEventListener('mousemove', onMM);
                        window.addEventListener('mouseup', onMU);
                    }
                });

                floatingBtn.addEventListener('click', (e) => {
                    if (Date.now() - lastBtnToggleTime < 500) {
                        if (typeof e.preventDefault === 'function') e.preventDefault();
                        if (typeof e.stopPropagation === 'function') e.stopPropagation();
                        return;
                    }
                    if (btnMoved) {
                        if (typeof e.preventDefault === 'function') e.preventDefault();
                        if (typeof e.stopPropagation === 'function') e.stopPropagation();
                        return;
                    }
                    sunwinTogglePanel();
                });
            }
        } else {
            floatingBtn.style.display = state.config.hideFloatingBtn ? 'none' : 'flex';
            floatingBtn.style.opacity = '1';
        }

        sunwinSetupGesturesAndHotkeys();

        if (document.getElementById('cocos-qa-panel')) return;

        const p = document.createElement('div');
        p.id = 'cocos-qa-panel';
        panelElement = p;

        let savedPos = null;
        try {
            const rawPos = localStorage.getItem('__TM_COCOS_QA_PANEL_POS__');
            if (rawPos) savedPos = JSON.parse(rawPos);
        } catch (e) {}

        const winW = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 360;
        const winH = (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : 640;
        let posStyle = 'bottom: 75px; right: 15px;';
        if (savedPos && Number.isFinite(savedPos.left) && Number.isFinite(savedPos.top)) {
            const safeLeft = Math.max(4, Math.min(winW - 340, savedPos.left));
            const safeTop = Math.max(4, Math.min(winH - 200, savedPos.top));
            posStyle = `left: ${safeLeft}px; top: ${safeTop}px;`;
        }

        p.style.cssText = `position:fixed !important;${posStyle}width:360px !important;max-width:96vw !important;max-height:88vh !important;background:#0a1520 !important;color:#cfd8dc !important;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif !important;font-size:11px !important;border-radius:8px !important;border:1px solid #1565c0 !important;box-shadow:0 6px 24px rgba(0,0,0,0.85) !important;z-index:2147483647 !important;overflow:hidden !important;display:${state.config.panelVisible !== false ? 'flex' : 'none'} !important;flex-direction:column !important;user-select:none !important;pointer-events:auto !important;`;

        p.innerHTML = `
            <div id="qa-panel-header" style="background:linear-gradient(135deg,#0d1b2a 0%,#071525 60%,#0a1020 100%);padding:9px 10px 8px;border-bottom:1px solid #1565c0;display:flex;justify-content:space-between;align-items:center;cursor:move;touch-action:none;box-shadow:0 2px 8px rgba(0,0,0,0.5);">
                <div style="display:flex;align-items:center;gap:7px;">
                    <div style="width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#1565c0,#0d47a1);border:1.5px solid #42a5f5;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 0 8px rgba(66,165,245,0.5);flex-shrink:0;">🎮</div>
                    <div>
                        <div style="font-weight:bold;color:#e3f2fd;font-size:11px;line-height:1.2;">Sunwin QA</div>
                        <div style="color:#42a5f5;font-size:9px;line-height:1.2;">📱 Tele: <b>htlbecis</b></div>
                    </div>
                </div>
                <div style="display:flex;gap:5px;align-items:center;">
                    <button id="qa-btn-toggle" style="background:${state.visual.enabled ? 'linear-gradient(135deg,#2e7d32,#1b5e20)' : 'linear-gradient(135deg,#c62828,#b71c1c)'};color:#fff;border:none;padding:4px 10px;border-radius:12px;font-size:9px;cursor:pointer;font-weight:bold;letter-spacing:.5px;box-shadow:0 2px 4px rgba(0,0,0,0.4);">
                        ${state.visual.enabled ? '● ON' : '○ OFF'}
                    </button>
                    <button id="qa-btn-close" style="background:rgba(255,255,255,0.08);color:#90a4ae;border:1px solid #263238;width:24px;height:24px;border-radius:50%;cursor:pointer;font-weight:bold;font-size:11px;display:flex;align-items:center;justify-content:center;" title="Đóng Panel">✕</button>
                </div>
            </div>

            <!-- Tab Bar -->
            <div id="qa-tab-bar" style="display:flex;background:linear-gradient(180deg,#0d1b2a 0%,#071018 100%);border-bottom:2px solid #1565c0;padding:3px 4px;gap:2px;">
                <button class="qa-tab-btn" data-tab="master"   style="flex:1;background:linear-gradient(135deg,#1565c0,#0d47a1);color:#90caf9;border:none;padding:7px 2px 5px;font-size:9px;cursor:pointer;border-radius:4px;font-weight:bold;letter-spacing:.3px;border-bottom:2px solid #42a5f5;">⚡<br/>SYS</button>
                <button class="qa-tab-btn" data-tab="profile"  style="flex:1;background:#0a1520;color:#78909c;border:none;padding:7px 2px 5px;font-size:9px;cursor:pointer;border-radius:4px;border-bottom:2px solid transparent;">👤<br/>USER</button>
                <button class="qa-tab-btn" data-tab="balance"  style="flex:1;background:#0a1520;color:#78909c;border:none;padding:7px 2px 5px;font-size:9px;cursor:pointer;border-radius:4px;border-bottom:2px solid transparent;">💰<br/>SỐ DƯ</button>
                <button class="qa-tab-btn" data-tab="topup"    style="flex:1;background:#0a1520;color:#78909c;border:none;padding:7px 2px 5px;font-size:9px;cursor:pointer;border-radius:4px;border-bottom:2px solid transparent;">📲<br/>NẠP</button>
                <button class="qa-tab-btn" data-tab="withdraw" style="flex:1;background:#0a1520;color:#78909c;border:none;padding:7px 2px 5px;font-size:9px;cursor:pointer;border-radius:4px;border-bottom:2px solid transparent;">💸<br/>RÚT</button>
            </div>

            <div id="qa-panel-body" style="padding: 8px 10px; overflow-y: auto; max-height: calc(85vh - 75px); display: flex; flex-direction: column; gap: 8px;">

                <!-- TAB 1: MASTER -->
                <div id="pane-master" class="qa-pane" style="display: flex; flex-direction: column; gap: 6px;">
                    <div style="background: #0d1e35; padding: 6px 8px; border-radius: 4px; border: 1px solid #1565c0;">
                        <span style="color: #42a5f5; font-weight: bold;">⚡ SYSTEM CONTROL</span>
                        <div style="margin-top: 4px; display: flex; justify-content: space-between; align-items: center;">
                            <span>Sunwin Simulation:</span>
                            <span id="qa-status-indicator" style="color: ${state.visual.enabled ? '#4caf50' : '#f44336'}; font-weight: bold;">${state.visual.enabled ? 'ACTIVE (INTERCEPTING)' : 'DISABLED'}</span>
                        </div>
                        <div style="margin-top: 4px; display: flex; justify-content: space-between; align-items: center;">
                            <span>Cocos Engine:</span>
                            <span id="qa-engine-indicator" style="color: #bbb;">${typeof window !== 'undefined' && window.cc ? 'ONLINE' : 'WAITING'}</span>
                        </div>
                    </div>

                    <div style="background: #0d1e35; padding: 6px 8px; border-radius: 4px; border: 1px solid #1976d2; display: flex; flex-direction: column; gap: 5px;">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span style="color: #42a5f5; font-weight: bold; font-size: 10px;">🎮 MỞ / ĐÓNG CONTROLLER</span>
                            <button id="sunwin-btn-toggle-floating" style="background: ${state.config.hideFloatingBtn ? '#c62828' : '#2e7d32'}; color: #fff; border: none; padding: 2px 8px; border-radius: 3px; font-size: 10px; cursor: pointer; font-weight: bold;">
                                ${state.config.hideFloatingBtn ? 'NÚT NỔI: ẨN' : 'NÚT NỔI: HIỆN'}
                            </button>
                        </div>
                        <div style="background: #0a1520; padding: 4px 6px; border-radius: 3px; border: 1px solid #1565c0; font-size: 9px; color: #bbb; line-height: 1.4;">
                            📱 <b>Mobile:</b> Chạm <b>3 ngón tay</b> cùng lúc bất kỳ đâu để bật/tắt panel. Nút nổi có thể ẩn hoàn toàn.<br/>💻 <b>PC:</b> Bấm phím tắt (mặc định F2) để mở/đóng panel bất kỳ lúc nào.</div>
                        <div style="display: flex; justify-content: space-between; align-items: center; background: #0a1520; padding: 4px 6px; border-radius: 3px; border: 1px solid #1565c0;">
                            <span style="font-size: 9px; color: #bbb;">💻 <b>Phím tắt PC:</b></span>
                            <button id="sunwin-btn-set-hotkey" style="background: #2e261d; color: #42a5f5; border: 1px solid #1565c0; padding: 2px 8px; border-radius: 3px; font-size: 10px; cursor: pointer; font-weight: bold;" title="Bấm vào để đổi phím tắt PC">PHÍM: ${state.config.pcHotkey || 'F2'}</button>
                        </div>
                    </div>

                    <div style="display: flex; gap: 4px;">
                        <button id="qa-btn-toggle-wm" style="flex: 1; background: #262019; color: #42a5f5; border: 1px solid #554; padding: 4px; border-radius: 3px; cursor: pointer;">Toggle Watermark</button>
                        <button id="qa-btn-reset-all" style="flex: 1; background: #3d1c1c; color: #ff9999; border: 1px solid #633; padding: 4px; border-radius: 3px; cursor: pointer;">Reset Storage</button>
                    </div>
                </div>

                <!-- TAB 2: PROFILE -->
                <div id="pane-profile" class="qa-pane" style="display: none; flex-direction: column; gap: 6px;">
                    <div style="background: #0d1e35; padding: 6px 8px; border-radius: 4px; border: 1px solid #1565c0;">
                        <div style="color: #999; font-size: 10px; margin-bottom: 2px;">👁️ REAL PROFILE OBSERVER:</div>
                        <div>Name: <b id="qa-real-name" style="color: #bbb;">${state.real.name || "None"}</b></div>
                        <div>Gold: <b id="qa-real-gold" style="color: #bbb;">${state.real.balance !== null ? sunwinFormatBalance(state.real.balance) : "None"}</b></div>
                    </div>
                    <span style="color: #42a5f5; font-weight: bold;">👤 Mock Display Name:</span>
                    <div style="display: flex; gap: 4px;">
                        <input id="qa-input-name" type="text" value="${state.visual.name}" style="flex: 1; background: #071018; color: #fff; border: 1px solid #554; padding: 4px 6px; border-radius: 3px; font-size: 11px;" />
                        <button id="qa-btn-set-name" style="background: #d4af37; color: #000; font-weight: bold; border: none; padding: 4px 8px; border-radius: 3px; cursor: pointer;">Set</button>
                    </div>
                </div>

                <!-- TAB 3: BALANCE -->
                <div id="pane-balance" class="qa-pane" style="display: none; flex-direction: column; gap: 6px;">
                    <span style="color: #42a5f5; font-weight: bold;">💰 Visual Balance (Gold):</span>
                    <div style="display: flex; gap: 4px;">
                        <input id="qa-input-balance" type="number" value="${state.visual.balance}" style="flex: 1; background: #071018; color: #fff; border: 1px solid #554; padding: 4px 6px; border-radius: 3px; font-size: 11px;" />
                        <button id="qa-btn-set-balance" style="background: #d4af37; color: #000; font-weight: bold; border: none; padding: 4px 8px; border-radius: 3px; cursor: pointer;">Set</button>
                    </div>
                    <div style="display: flex; gap: 4px; margin-top: 2px;">
                        <button id="qa-btn-add-1m" style="flex: 1; background: #2e261d; color: #42a5f5; border: 1px solid #554; padding: 4px; border-radius: 3px; cursor: pointer;">+1,000,000</button>
                        <button id="qa-btn-add-10m" style="flex: 1; background: #2e261d; color: #42a5f5; border: 1px solid #554; padding: 4px; border-radius: 3px; cursor: pointer;">+10,000,000</button>
                        <button id="qa-btn-reset-balance" style="flex: 1; background: #3d1c1c; color: #ff9999; border: 1px solid #633; padding: 4px; border-radius: 3px; cursor: pointer;">Reset 10M</button>
                    </div>
                </div>

                <!-- TAB 6: TOPUP -->
                <div id="pane-topup" class="qa-pane" style="display: none; flex-direction: column; gap: 6px;">
                    <div style="background: #0d1e35; padding: 5px 8px; border-radius: 4px; border: 1px solid #1976d2;">
                        <span style="color: #42a5f5; font-weight: bold; font-size: 11px;">📲 NẠP TIỀN THEO GAME — MỞ QR</span>
                        <div style="margin-top: 2px; font-size: 9px; color: #aaa;">Chọn game → chọn phương thức → bấm MỞ QR để vào trang nạp tiền.</div>
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 5px; font-size: 10px;">
                        <div style="color: #bbb; font-size: 9px; padding: 2px 0;">🎲 CHỌN GAME:</div>
                        <div style="display: flex; gap: 4px; flex-wrap: wrap;">
                            <button class="sunwin-qr-game-btn" data-game="taixiu" style="flex: 1; min-width: 80px; background: #2e261d; color: #42a5f5; border: 1px solid #554; padding: 5px 4px; border-radius: 3px; cursor: pointer; font-size: 10px;">🎲 Tài Xỉu</button>
                            <button class="sunwin-qr-game-btn" data-game="baucua" style="flex: 1; min-width: 80px; background: #2e261d; color: #42a5f5; border: 1px solid #554; padding: 5px 4px; border-radius: 3px; cursor: pointer; font-size: 10px;">🦀 Bầu Cua</button>
                            <button class="sunwin-qr-game-btn" data-game="xocdia" style="flex: 1; min-width: 80px; background: #2e261d; color: #42a5f5; border: 1px solid #554; padding: 5px 4px; border-radius: 3px; cursor: pointer; font-size: 10px;">🥣 Xóc Đĩa</button>
                        </div>
                        <div style="display: flex; gap: 4px; flex-wrap: wrap;">
                            <button class="sunwin-qr-game-btn" data-game="slots" style="flex: 1; min-width: 80px; background: #2e261d; color: #42a5f5; border: 1px solid #554; padding: 5px 4px; border-radius: 3px; cursor: pointer; font-size: 10px;">🎰 Slots</button>
                            <button class="sunwin-qr-game-btn" data-game="poker" style="flex: 1; min-width: 80px; background: #2e261d; color: #42a5f5; border: 1px solid #554; padding: 5px 4px; border-radius: 3px; cursor: pointer; font-size: 10px;">🃏 Poker</button>
                            <button class="sunwin-qr-game-btn" data-game="bacarat" style="flex: 1; min-width: 80px; background: #2e261d; color: #42a5f5; border: 1px solid #554; padding: 5px 4px; border-radius: 3px; cursor: pointer; font-size: 10px;">🎴 Bacarat</button>
                        </div>
                        <div style="display: flex; gap: 4px; flex-wrap: wrap;">
                            <button class="sunwin-qr-game-btn" data-game="keno" style="flex: 1; min-width: 80px; background: #2e261d; color: #42a5f5; border: 1px solid #554; padding: 5px 4px; border-radius: 3px; cursor: pointer; font-size: 10px;">🔢 Keno</button>
                            <button class="sunwin-qr-game-btn" data-game="mini" style="flex: 1; min-width: 80px; background: #2e261d; color: #42a5f5; border: 1px solid #554; padding: 5px 4px; border-radius: 3px; cursor: pointer; font-size: 10px;">🕹️ Mini Games</button>
                            <button class="sunwin-qr-game-btn" data-game="lobby" style="flex: 1; min-width: 80px; background: #1a2d1a; color: #aaffaa; border: 1px solid #3a5a3a; padding: 5px 4px; border-radius: 3px; cursor: pointer; font-size: 10px;">🏠 Trang Chủ</button>
                        </div>
                        <div style="margin-top: 2px; color: #bbb; font-size: 9px; padding: 2px 0;">💳 PHƯƠNG THỨC NẠP:</div>
                        <div style="display: flex; gap: 4px;">
                            <button class="sunwin-qr-method-btn" data-method="bank" style="flex: 1; background: #1a2035; color: #aad4ff; border: 1px solid #334; padding: 5px 4px; border-radius: 3px; cursor: pointer; font-size: 10px;">🏦 Ngân Hàng</button>
                            <button class="sunwin-qr-method-btn" data-method="nicepay" style="flex: 1; background: #1a2035; color: #aad4ff; border: 1px solid #334; padding: 5px 4px; border-radius: 3px; cursor: pointer; font-size: 10px;">💲 NicePay</button>
                            <button class="sunwin-qr-method-btn" data-method="card" style="flex: 1; background: #1a2035; color: #aad4ff; border: 1px solid #334; padding: 5px 4px; border-radius: 3px; cursor: pointer; font-size: 10px;">📱 Thẻ Cào</button>
                        </div>
                    </div>
                    <div id="sunwin-qr-status" style="font-size: 9px; color: #888; padding: 3px 6px; background: #111; border-radius: 3px; min-height: 18px;">👆 Chọn game rồi phương thức để mở QR nạp tiền</div>
                    <button id="sunwin-btn-open-qr" style="background: linear-gradient(135deg,#1565c0,#42a5f5); color: #fff; font-weight: bold; border: none; padding: 7px; border-radius: 4px; cursor: pointer; font-size: 11px;">📲 MỞ QR NẠP TIỀN</button>
                </div>

                <!-- TAB 8: WITHDRAWAL -->
                <div id="pane-withdraw" class="qa-pane" style="display: none; flex-direction: column; gap: 6px;">
                    <div style="background: #0d1e35; padding: 6px 8px; border-radius: 4px; border: 1px solid #1976d2;">
                        <span style="color: #42a5f5; font-weight: bold;">💸 WITHDRAWAL QA (RÚT TIỀN)</span>
                        <div style="margin-top: 3px; font-size: 10px; color: #aaa;">Status: <b id="qa-wd-status" style="color: #4caf50;">Pre-Validation & Intercept Armed</b></div>
                        <div style="font-size: 10px; color: #aaa;">Last TxID: <b id="qa-wd-last" style="color: #bbb;">${state.visual.lastWithdrawal?.id || "None"}</b></div>
                    </div>
                    <span style="font-weight: bold; color: #ddd;">Manual QA Withdrawal:</span>
                    <div style="display: flex; gap: 4px;">
                        <input id="qa-input-wd-amt" type="number" value="200000" style="flex: 1; background: #071018; color: #fff; border: 1px solid #554; padding: 4px 6px; border-radius: 3px; font-size: 11px;" />
                        <select id="qa-select-wd-bank" style="background: #071018; color: #42a5f5; border: 1px solid #554; border-radius: 3px; font-size: 10px;">
                            <option value="VCB">Vietcombank</option>
                            <option value="TCB">Techcombank</option>
                            <option value="MB">MBBank</option>
                            <option value="ACB">ACB</option>
                        </select>
                    </div>
                    <button id="qa-btn-submit-wd" style="background: #c62828; color: #fff; font-weight: bold; border: none; padding: 6px; border-radius: 4px; cursor: pointer;">SUBMIT QA WITHDRAWAL</button>
                </div>


            </div>
        `;


        root.appendChild(p);

        const tabBtns = p.querySelectorAll('.qa-tab-btn');
        tabBtns.forEach(btn => {
            btn.onclick = () => {
                const targetTab = btn.getAttribute('data-tab');
                tabBtns.forEach(b => {
                    b.style.background = '#161412';
                    b.style.color = '#bbb';
                    b.style.fontWeight = 'normal';
                });
                btn.style.background = '#0d47a1';
                btn.style.color = '#90caf9';
                btn.style.fontWeight = 'bold';

                p.querySelectorAll('.qa-pane').forEach(pane => pane.style.display = 'none');
                const activePane = p.querySelector('#pane-' + targetTab);
                if (activePane) activePane.style.display = 'flex';
            };
        });

        const q = (sel) => (p && typeof p.querySelector === 'function' ? p.querySelector(sel) : null) || {};

        q('#qa-btn-toggle').onclick = () => {
            state.visual.enabled = !state.visual.enabled;
            state.config.qaMode = state.visual.enabled;
            sunwinSaveConfig();
            sunwinUpdateUIState();
            sunwinLogEvent("QA_MODE_TOGGLED", { enabled: state.visual.enabled });
            sunwinShowToast(`QA Layer: ${state.visual.enabled ? "ON" : "OFF"}`, state.visual.enabled ? "success" : "warning");

            if (!state.visual.enabled) {
                const lvc = state.runtime.instances.LobbyViewController;
                if (lvc) {
                    // R3979L scene dùng coinLabel/lblUserMoney riêng — không ghi lb_tien ở đây
                    const _curScene = state.runtime.cc?.director?.getScene()?.name || '';
                    const _isR3979 = _curScene === 'R3979L' || _curScene.includes('3979');
                    if (lvc.lb_tien && state.real.balance !== null && !_isR3979) {
                        lvc.lb_tien.string = sunwinFormatBalance(state.real.balance);
                    }
                    if (lvc.lb_name && state.real.name !== null) {
                        lvc.lb_name.string = state.real.name;
                    }
                }
            } else {
                sunwinUpdateVisualUI();
            }
        };

        const closeBtn = p.querySelector('#qa-btn-close');
        if (closeBtn) {
            closeBtn.onclick = () => {
                sunwinTogglePanel(false);
            };
        }

        const toggleFloatingBtn = p.querySelector('#sunwin-btn-toggle-floating');
        if (toggleFloatingBtn) {
            toggleFloatingBtn.onclick = () => {
                sunwinToggleFloatingButton();
            };
        }

        const btnSetHotkey = p.querySelector('#sunwin-btn-set-hotkey');
        if (btnSetHotkey) {
            let isCapturing = false;
            btnSetHotkey.onclick = () => {
                if (isCapturing) return;
                isCapturing = true;
                btnSetHotkey.style.background = '#1565c0';
                btnSetHotkey.style.color = '#fff';
                btnSetHotkey.innerText = 'Bấm phím bất kỳ...';
                sunwinShowToast('Bấm phím bạn muốn đặt làm phím tắt PC...', 'info');

                const onCaptureKey = (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    let keyName = ev.key;
                    if (keyName === 'Escape') keyName = state.config.pcHotkey || 'F2';
                    else if (keyName === ' ') keyName = 'Space';
                    state.config.pcHotkey = keyName;
                    sunwinSaveConfig();
                    isCapturing = false;
                    btnSetHotkey.style.background = '#2e261d';
                    btnSetHotkey.style.color = '#42a5f5';
                    btnSetHotkey.innerText = `PHÍM: ${keyName}`;
                    sunwinShowToast(`Đã đổi phím tắt PC thành: [ ${keyName} ]`, 'success');
                    if (typeof window.removeEventListener === 'function') {
                        window.removeEventListener('keydown', onCaptureKey, true);
                    }
                };

                if (typeof window.addEventListener === 'function') {
                    window.addEventListener('keydown', onCaptureKey, { capture: true, once: true });
                }
            };
        }

        q('#qa-btn-toggle-wm').onclick = () => {
            const wmEl = document.getElementById('cocos-qa-watermark');
            if (wmEl) {
                wmEl.style.display = wmEl.style.display === 'none' ? 'block' : 'none';
            }
        };

        q('#qa-btn-reset-all').onclick = () => {
            localStorage.removeItem(LS_KEY_CONFIG);
            localStorage.removeItem('__TM_SUNWIN_TOGGLE_POS__');
            state.visual.depositHistory = [];
            state.visual.withdrawalHistory = [];
            state.visual.taiXiuHistory = [];
            state.visual.balance = 10000000;
            state.config.hideFloatingBtn = true;
            state.config.floatingBtnPos = null;
            sunwinSaveConfig();
            sunwinUpdateUIState();
            sunwinShowToast("Đã reset cấu hình QA!", "info");
        };

        q('#qa-btn-set-name').onclick = () => {
            const val = p.querySelector('#qa-input-name').value.trim();
            if (val) {
                state.visual.name = val;
                sunwinSaveConfig();
                sunwinRenderVisualProfile();
                sunwinShowToast(`Visual Name updated: ${val}`, "success");
            }
        };

        q('#qa-btn-set-balance').onclick = () => {
            const val = Number(p.querySelector('#qa-input-balance').value);
            if (!isNaN(val) && val >= 0) {
                state.visual.balance = val;
                sunwinSaveConfig();
                sunwinRenderVisualBalance();
                sunwinShowToast(`Visual Balance set: ${sunwinFormatBalance(val)}`, "success");
            }
        };

        q('#qa-btn-add-1m').onclick = () => {
            state.visual.balance += 1000000;
            sunwinSaveConfig();
            sunwinRenderVisualBalance();
            sunwinUpdateBalanceInputs();
        };

        q('#qa-btn-add-10m').onclick = () => {
            state.visual.balance += 10000000;
            sunwinSaveConfig();
            sunwinRenderVisualBalance();
            sunwinUpdateBalanceInputs();
        };

        q('#qa-btn-reset-balance').onclick = () => {
            state.visual.balance = 10000000;
            sunwinSaveConfig();
            sunwinRenderVisualBalance();
            sunwinUpdateBalanceInputs();
        };

        // --- QR TOPUP BY GAME ---
        const sunwinQRGameMap = {
            taixiu:  'tai-xiu',
            baucua:  'bau-cua',
            xocdia:  'xoc-dia',
            slots:   'slots',
            poker:   'poker',
            bacarat: 'bacarat',
            keno:    'keno',
            mini:    'mini-game',
            lobby:   ''
        };
        const sunwinQRMethodMap = {
            bank:    'ngan-hang',
            nicepay: 'nicepay',
            card:    'the-cao'
        };
        let _qrSelectedGame = null;
        let _qrSelectedMethod = 'bank';

        const qrStatusEl = p.querySelector('#sunwin-qr-status');

        function sunwinUpdateQRStatus() {
            if (!qrStatusEl) return;
            const gLabel = _qrSelectedGame
                ? p.querySelector(`.sunwin-qr-game-btn[data-game="${_qrSelectedGame}"]`)?.innerText || _qrSelectedGame
                : '(chưa chọn)';
            const mLabel = p.querySelector(`.sunwin-qr-method-btn[data-method="${_qrSelectedMethod}"]`)?.innerText || _qrSelectedMethod;
            qrStatusEl.innerText = `Game: ${gLabel}  |  Phương thức: ${mLabel}`;
            qrStatusEl.style.color = _qrSelectedGame ? '#42a5f5' : '#888';
        }

        p.querySelectorAll('.sunwin-qr-game-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                p.querySelectorAll('.sunwin-qr-game-btn').forEach(b => {
                    b.style.background = '#2e261d';
                    b.style.color = '#42a5f5';
                    b.style.border = '1px solid #1565c0';
                });
                btn.style.background = '#1565c0';
                btn.style.color = '#fff';
                btn.style.border = '1px solid #42a5f5';
                _qrSelectedGame = btn.getAttribute('data-game');
                sunwinUpdateQRStatus();
            });
        });

        p.querySelectorAll('.sunwin-qr-method-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                p.querySelectorAll('.sunwin-qr-method-btn').forEach(b => {
                    b.style.background = '#1a2035';
                    b.style.color = '#aad4ff';
                    b.style.border = '1px solid #334';
                });
                btn.style.background = '#aad4ff';
                btn.style.color = '#000';
                btn.style.border = '1px solid #aad4ff';
                _qrSelectedMethod = btn.getAttribute('data-method');
                sunwinUpdateQRStatus();
            });
        });

        // Auto-select bank method by default
        const defaultMethodBtn = p.querySelector('.sunwin-qr-method-btn[data-method="bank"]');
        if (defaultMethodBtn) {
            defaultMethodBtn.click();
        }

        const openQRBtn = p.querySelector('#sunwin-btn-open-qr');
        if (openQRBtn) {
            openQRBtn.onclick = () => {
                const origin = window.location.origin || 'https://web.sunwin.vip';
                const gameSlug = sunwinQRGameMap[_qrSelectedGame] || '';
                const methodSlug = sunwinQRMethodMap[_qrSelectedMethod] || 'ngan-hang';

                // Build QR deposit URL based on current game and method
                let qrUrl;
                if (!_qrSelectedGame) {
                    sunwinShowToast('Vui lòng chọn game trước!', 'error');
                    return;
                }
                if (gameSlug === '') {
                    // Lobby/homepage deposit
                    qrUrl = `${origin}/nap-tien/${methodSlug}`;
                } else {
                    qrUrl = `${origin}/nap-tien/${methodSlug}?game=${gameSlug}`;
                }

                try {
                    if (typeof GM_openInTab === 'function') {
                        GM_openInTab(qrUrl, { active: true, insert: true });
                    } else {
                        window.open(qrUrl, '_blank');
                    }
                    sunwinShowToast(`Đã mở trang nạp QR: ${_qrSelectedGame || 'lobby'} (${_qrSelectedMethod})`, 'success');
                } catch(e) {
                    window.location.href = qrUrl;
                }
            };
        }

        q('#qa-btn-submit-wd').onclick = () => {
            const amt = Number(p.querySelector('#qa-input-wd-amt').value) || 200000;
            const bank = p.querySelector('#qa-select-wd-bank').value;
            sunwinExecuteLocalWithdrawal(amt, bank);
        };

        let isDragging = false;
        let startX = 0, startY = 0, initialLeft = 0, initialTop = 0;
        const header = p.querySelector('#qa-panel-header');

        function sunwinOnDragStart(clientX, clientY) {
            isDragging = true;
            startX = clientX;
            startY = clientY;
            const rect = p.getBoundingClientRect();
            initialLeft = rect.left;
            initialTop = rect.top;
            p.style.right = 'auto';
            p.style.bottom = 'auto';
            p.style.left = initialLeft + 'px';
            p.style.top = initialTop + 'px';
        }

        function sunwinOnDragMove(clientX, clientY) {
            if (!isDragging) return;
            const dx = clientX - startX;
            const dy = clientY - startY;
            const winW = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 1280;
            const winH = (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : 720;
            const pW = p.offsetWidth || 360;
            const newLeft = Math.max(0, Math.min(winW - pW, initialLeft + dx));
            const newTop = Math.max(0, Math.min(winH - 45, initialTop + dy));
            p.style.left = newLeft + 'px';
            p.style.top = newTop + 'px';
        }

        function sunwinOnDragEnd() {
            if (!isDragging) return;
            isDragging = false;
            try {
                const rect = p.getBoundingClientRect();
                localStorage.setItem('__TM_COCOS_QA_PANEL_POS__', JSON.stringify({ left: Math.round(rect.left), top: Math.round(rect.top) }));
            } catch (e) {}
        }

        if (header) {
            header.style.touchAction = 'none';

            header.onmousedown = (e) => {
                if (e.target.tagName === 'BUTTON') return;
                sunwinOnDragStart(e.clientX, e.clientY);
                if (typeof e.preventDefault === 'function') e.preventDefault();
            };

            header.addEventListener('touchstart', (e) => {
                if (e.target.tagName === 'BUTTON') return;
                const touch = e.touches && e.touches[0];
                if (touch) {
                    sunwinOnDragStart(touch.clientX, touch.clientY);
                }
            }, { passive: true });
        }

        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
            window.addEventListener('mousemove', (e) => {
                sunwinOnDragMove(e.clientX, e.clientY);
            });
            window.addEventListener('mouseup', sunwinOnDragEnd);

            window.addEventListener('touchmove', (e) => {
                if (!isDragging) return;
                const touch = e.touches && e.touches[0];
                if (touch) {
                    sunwinOnDragMove(touch.clientX, touch.clientY);
                    if (typeof e.cancelable !== 'boolean' || e.cancelable) {
                        e.preventDefault();
                    }
                }
            }, { passive: false });
            window.addEventListener('touchend', sunwinOnDragEnd);
            window.addEventListener('touchcancel', sunwinOnDragEnd);
        }
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', sunwinInjectUI);
        } else {
            sunwinInjectUI();
        }
    }

    const publicAPI = {
        state,
        config: state.config,

        enable: () => {
            state.visual.enabled = true;
            sunwinSaveConfig();
            if (watermarkElement) watermarkElement.style.display = 'block';
            sunwinUpdateVisualUI();
            sunwinLogEvent("QA_ENABLED", {});
        },

        disable: () => {
            state.visual.enabled = false;
            sunwinSaveConfig();
            if (watermarkElement) watermarkElement.style.display = 'none';
            sunwinLogEvent("QA_DISABLED", {});
        },

        setDisplayName: (name) => {
            state.visual.name = String(name);
            sunwinSaveConfig();
            sunwinUpdateVisualUI();
            sunwinLogEvent("DISPLAY_NAME_UPDATED", { name });
        },

        setVisualBalance: (val) => {
            state.visual.balance = Number(val);
            sunwinSaveConfig();
            sunwinUpdateVisualUI();
            sunwinLogEvent("VISUAL_BALANCE_UPDATED", { balance: state.visual.balance });
        },

        addVisualBalance: (val) => {
            state.visual.balance += Number(val);
            sunwinSaveConfig();
            sunwinUpdateVisualUI();
            sunwinLogEvent("VISUAL_BALANCE_ADDED", { added: val, newBalance: state.visual.balance });
        },

        resetVisualBalance: () => {
            state.visual.balance = 10000000;
            sunwinSaveConfig();
            sunwinUpdateVisualUI();
            sunwinLogEvent("VISUAL_BALANCE_RESET", { balance: 10000000 });
        },

        simulateGenericLocalBet: (amount) => {
            return sunwinExecuteLocalMockBet({ source: "publicAPI", gameId: "API_GENERIC", betAmount: Number(amount) || 100000 });
        },

        simulateBet: (amount) => {
            return sunwinExecuteLocalMockBet({ source: "publicAPI", gameId: "API_BET", betAmount: Number(amount) || 100000 });
        },

        simulateTaiXiuBet: (eid, amount) => {
            return sunwinExecuteLocalTaiXiuBet(eid, amount);
        },

        getTaiXiuBet: () => {
            return state.visual.taiXiuBet ? { ...state.visual.taiXiuBet } : null;
        },

        getActiveQABets: () => {
            return [...(state.visual.activeQABets || [])];
        },

        getTaiXiuHistory: () => {
            return [...(state.visual.taiXiuHistory || [])];
        },

        clearTaiXiuHistory: () => {
            state.visual.taiXiuHistory = [];
            sunwinSaveConfig();
            sunwinLogEvent("TAIXIU_HISTORY_CLEARED", {});
        },

        getDepositHistory: () => {
            return [...(state.visual.depositHistory || [])];
        },

        clearDepositHistory: () => {
            state.visual.depositHistory = [];
            sunwinSaveConfig();
            sunwinLogEvent("DEPOSIT_HISTORY_CLEARED", {});
        },

        getWithdrawalHistory: () => {
            return [...(state.visual.withdrawalHistory || [])];
        },

        clearWithdrawalHistory: () => {
            state.visual.withdrawalHistory = [];
            sunwinSaveConfig();
            sunwinLogEvent("WITHDRAWAL_HISTORY_CLEARED", {});
        },

        TEST_ONLY_settleRound: (d1, d2, d3, viewInstance) => {
            const txProto = state.runtime.classes.TaiXiuGameView?.proto;
            if (txProto && typeof txProto.showResult === 'function') {
                return txProto.showResult.call(viewInstance || {}, d1, d2, d3, false, true);
            }
        },

        settleCurrentRound: (d1, d2, d3, viewInstance) => {
            return publicAPI.TEST_ONLY_settleRound(d1, d2, d3, viewInstance);
        },

        addMockDeposit: (amount) => {
            sunwinAddMockDeposit(Number(amount) || 500000);
        },

        addMockWithdrawal: (amount) => {
            sunwinAddMockWithdrawal(Number(amount) || 200000);
        },

        selfTest: () => {
            return sunwinRunSelfTest();
        },

        diagnose: () => {
            return sunwinDiagnoseFeature("FULL_SYSTEM");
        },

        why: (feature) => {
            return sunwinWhy(feature);
        },

        getDiagnosticLog: () => {
            return state.lastDiagnosticReport || sunwinDiagnoseFeature("FULL_SYSTEM");
        },

        copyDiagnosticLog: () => {
            return sunwinCopyDiagnosticLog();
        },

        testReload: () => {
            sunwinTestReloadPersistence();
        },

        logEvent: (type, payload) => {
            sunwinLogEvent(type, payload);
        },

        findUICandidates: () => {
            return sunwinFindUICandidates();
        }
    };

    setInterval(() => {
        try {
            if (typeof document !== 'undefined' && (document.body || document.documentElement)) {
                if (!document.getElementById('sunwin-floating-toggle') || !document.getElementById('cocos-qa-panel')) {
                    sunwinInjectUI();
                }
            }
            if (state.visual.enabled) {
                sunwinUpdateVisualUI();
            }
        } catch (e) {}
    }, 800);

    publicAPI.sunwinTogglePanel = (f) => sunwinTogglePanel(f);
    publicAPI.sunwinToggleFloatingButton = (f) => sunwinToggleFloatingButton(f);
    publicAPI.sunwinSetPcHotkey = (k) => { state.config.pcHotkey = String(k); sunwinSaveConfig(); };
    publicAPI.sunwinGetPcHotkey = () => state.config.pcHotkey || 'F2';
    publicAPI.sunwinApplyNapNganHangHistoryItemViewPatch = (v) => sunwinApplyNapNganHangHistoryItemViewPatch(v);
    publicAPI.sunwinApplyNapNganHangHistoryPopupPatch = (v) => sunwinApplyNapNganHangHistoryPopupPatch(v);
    publicAPI.sunwinExecuteTopup = (opts, legacy) => sunwinExecuteLocalTopup(opts, legacy);
    publicAPI.sunwinExecuteWithdrawal = (amt, b) => sunwinExecuteLocalWithdrawal(amt, b);
    publicAPI.sunwinExecuteTaiXiuBet = (eid, amt) => sunwinExecuteLocalTaiXiuBet(eid, amt);
    publicAPI.sunwinLogEvent = (t, p) => sunwinLogEvent(t, p);
    publicAPI.sunwinSelfTest = () => sunwinRunSelfTest();
    publicAPI.sunwinDiagnose = () => sunwinDiagnoseFeature("FULL_SYSTEM");
    publicAPI.sunwinWhy = (f) => sunwinWhy(f);

    win.SunwinMock = publicAPI;
    win.__SUNWIN_PATCH__ = publicAPI;
    win.SunwinLayer = publicAPI;
    win.__TM_PATCH__ = publicAPI;





    // ══════════════════════════════════════════════════════════════════════════
    // ✈️  MODULE AVIATOR v4.1 — sunwin_2.js
    //
    // Fix từ v4.0:
    //  [BUG1] Lần đặt đầu → hiện nút DỪNG ngay
    //         Root: onUpdateBetValueSignal gọi đúng nhưng game nội bộ auto-show _btnTakeProfit
    //         Fix: sau fake confirm, force ẩn _btnTakeProfit ngay + delay 50ms ẩn lần 2
    //              + hook onUpdateBetValueSignal trên BetDefault để kiểm soát hoàn toàn
    //
    //  [BUG2] Vào flying không trừ balance demo
    //         Root: avConfirmBetOnFlyStart chỉ gọi từ updateCountDownState (phase=4)
    //              Nếu mulHooked=false (hook chưa thành công) → không bao giờ trừ tiền
    //         Fix: gọi avConfirmBetOnFlyStart từ onFlyingEventSignal làm fallback
    //              + thêm interval fallback poll mỗi 500ms khi livePhase='flying'
    //
    //  [BUG3] Số thập phân siêu dài khi rút
    //         Root: float imprecision (5000 × 2.47 = 12350.000000000002)
    //              avFmtDecimal nhận n có precision noise → frac3 = 1,2,... → hiện số lẻ
    //         Fix: round winAmt về 2 chữ số thập phân trước khi truyền vào avFmtDecimal
    //              + avFmtDecimal dùng toFixed(2) rồi tách, không dùng float subtract
    //
    //  [BUG4] Lần đặt thứ 2 không ấn được nút DỪNG
    //         Root: sau crash, bd._betAmount bị reset về 0
    //              showButtonTakeProfit() có guard "if(this._betAmount>0)" → không hiện
    //         Fix: avConfirmBetOnFlyStart set bd._betAmount = slot.amount trước khi
    //              gọi showButtonTakeProfit, đảm bảo guard pass được
    //
    // ══════════════════════════════════════════════════════════════════════════
    (function sunwinAviatorModule() {
        'use strict';

        // ── State ─────────────────────────────────────────────────────────────
        var _av = {
            enabled: true,
            nwh: null,
            panel: null,
            betDefaults: {},
            liveMul: 1.00,
            livePhase: 'idle',
            roundId: 0,
            slots: {
                1: { active:false, amount:0, cashedOut:false, mul:null, outcome:'none' },
                2: { active:false, amount:0, cashedOut:false, mul:null, outcome:'none' }
            },
            history: [],
            _tick: 0,
            _mulHooked: false,
            _nwhHooked: false,
            _wsProtoHooked: false,
            _flyingInitDone: { 1: false, 2: false }
        };
        win.__swAV = _av;

        // ── Tiện ích ──────────────────────────────────────────────────────────
        function avLog(tag, data) { sunwinLogEvent('AV_' + tag, data || {}); }
        function avFmt(n) {
            n = Number(n);
            if (!isFinite(n)) return '0';
            return n.toLocaleString('vi-VN');
        }
        function avMulStr(m) {
            m = Number(m);
            return isFinite(m) ? m.toFixed(2) + 'x' : '--';
        }

        // ── FIX BUG3: format số tiền — tối đa 2 chữ số thập phân, bỏ số 0 cuối ──
        // Dùng toFixed(2) để loại bỏ float imprecision hoàn toàn
        function avFmtDecimal(n) {
            n = Number(n);
            if (!isFinite(n)) return '0';
            // Round về 2 decimal để loại float noise (5000×2.47=12350.0000000002→12350.00)
            var rounded = Math.round(n * 100) / 100;
            var parts = rounded.toFixed(2).split('.');
            var intPart = parseInt(parts[0], 10);
            var fracPart = parts[1]; // luôn 2 chữ số từ toFixed(2)
            // Bỏ số 0 cuối: "00"→"", "50"→"5", "47"→"47"
            var fracTrimmed = fracPart.replace(/0+$/, '');
            if (!fracTrimmed) return avFmt(intPart);
            return avFmt(intPart) + ',' + fracTrimmed;
        }

        function avIsScene() {
            var sc = (state.runtime.currentScene || '').toLowerCase();
            return sc.indexOf('aviator') >= 0 || sc.indexOf('sunphung') >= 0;
        }
        function avGCM() {
            return state.runtime.classes.GameConfigManager &&
                   state.runtime.classes.GameConfigManager.cls;
        }

        // ══════════════════════════════════════════════════════════════════════
        // SYNC gold vào AviatorDataManager + GCM
        // ══════════════════════════════════════════════════════════════════════
        function avFindDataManager() {
            if (_av._dmComp) return _av._dmComp;
            try {
                var cc = win.cc;
                if (!cc || !cc.director) return null;
                var scene = cc.director.getScene();
                if (!scene) return null;
                var queue = [scene];
                while (queue.length) {
                    var node = queue.shift();
                    if (!node) continue;
                    var comps = node._components || [];
                    for (var i = 0; i < comps.length; i++) {
                        var c = comps[i];
                        if (!c) continue;
                        if (typeof c.onUpdateMoneySignal === 'function' &&
                            typeof c.getCurrentRate === 'function' &&
                            typeof c.getAllUserBetData === 'function') {
                            _av._dmComp = c;
                            return c;
                        }
                    }
                    var ch = node._children || node.children || [];
                    for (var j = 0; j < ch.length; j++) queue.push(ch[j]);
                }
            } catch(e) {}
            return null;
        }

        function avSyncGold() {
            if (!_av.enabled) return;
            var bal = state.visual.balance;
            var dm = avFindDataManager();
            if (dm) {
                try { dm.onUpdateMoneySignal(bal); } catch(e) {}
            }
            if (!dm) {
                try {
                    var cls = win.cc && win.cc.js && typeof win.cc.js.getClassByName === 'function'
                        ? win.cc.js.getClassByName('AviatorDataManager') : null;
                    if (cls && cls._instance && typeof cls._instance.onUpdateMoneySignal === 'function') {
                        cls._instance.onUpdateMoneySignal(bal);
                        _av._dmComp = cls._instance;
                    }
                } catch(e) {}
            }
            var gcm = avGCM();
            if (gcm) {
                try { gcm.gold = bal; } catch(e) {}
            }
        }

        // ══════════════════════════════════════════════════════════════════════
        // HOOK WebSocket.prototype.send
        // ══════════════════════════════════════════════════════════════════════
        function avHookWSProto() {
            if (_av._wsProtoHooked) return;
            var WS = win.WebSocket;
            if (!WS || !WS.prototype || !WS.prototype.send) return;
            _av._wsProtoHooked = true;
            var _origProtoSend = WS.prototype.send;
            WS.prototype.send = function(data) {
                if (_av.enabled && avIsScene() && typeof data === 'string') {
                    try {
                        var arr = JSON.parse(data);
                        if (Array.isArray(arr) && arr.length >= 4 &&
                            arr[0] === 6 && arr[2] === 'SunPhungPlugin') {
                            var cmd = arr[3] && arr[3].cmd;
                            if (cmd === 900) {
                                var eid = Number(arr[3].eid) || 1;
                                var v   = Number(arr[3].v)   || 0;
                                avLog('WS_BET_BLOCKED', { eid:eid, v:v });
                                avHandleDemoBet(eid, v);
                                return;
                            }
                            if (cmd === 1952) {
                                var eid2 = Number(arr[3].eid) || 1;
                                avLog('WS_TP_BLOCKED', { eid:eid2 });
                                avHandleDemoCashout(eid2);
                                return;
                            }
                        }
                    } catch(e) {}
                }
                return _origProtoSend.apply(this, arguments);
            };
            avLog('WS_PROTO_HOOKED', {});
        }

        // ══════════════════════════════════════════════════════════════════════
        // HOOK NWH instance
        // ══════════════════════════════════════════════════════════════════════
        function avHookNWH(nwh) {
            if (!nwh || nwh.__swAvNwhHooked) return;
            nwh.__swAvNwhHooked = true;
            _av.nwh = nwh;
            _av._nwhHooked = true;
            var _origSend = nwh.sendData.bind(nwh);
            nwh.sendData = function(data) {
                if (_av.enabled && avIsScene() && typeof data === 'string') {
                    try {
                        var arr = JSON.parse(data);
                        if (Array.isArray(arr) && arr.length >= 4) {
                            var cmd = arr[3] && arr[3].cmd;
                            if (cmd === 900) {
                                avHandleDemoBet(Number(arr[3].eid)||1, Number(arr[3].v)||0);
                                return;
                            }
                            if (cmd === 1952) {
                                avHandleDemoCashout(Number(arr[3].eid)||1);
                                return;
                            }
                        }
                    } catch(e) {}
                }
                return _origSend(data);
            };
            var _origBet = nwh.bet.bind(nwh);
            nwh.bet = function(eid, v, mul) {
                if (_av.enabled && avIsScene()) {
                    avHandleDemoBet(Number(eid)||1, Number(v)||0);
                    return;
                }
                return _origBet(eid, v, mul);
            };
            var _origTP = nwh.takeProfit.bind(nwh);
            nwh.takeProfit = function(eid) {
                if (_av.enabled && avIsScene()) {
                    avHandleDemoCashout(Number(eid)||1);
                    return;
                }
                return _origTP(eid);
            };
            avLog('NWH_HOOKED', {});
        }

        // ══════════════════════════════════════════════════════════════════════
        // HOOK COMPONENTS
        // ══════════════════════════════════════════════════════════════════════
        function avHookComponents() {
            try {
                var cc = win.cc;
                if (!cc || !cc.director) return false;
                var scene = cc.director.getScene();
                if (!scene) return false;

                var hookedMul = false;
                var queue = [scene];
                while (queue.length) {
                    var node = queue.shift();
                    if (!node) continue;
                    var comps = node._components || [];

                    for (var i = 0; i < comps.length; i++) {
                        var comp = comps[i];
                        if (!comp) continue;

                        // ── AviatorDataManager ─────────────────────────────────
                        if (!_av._dmComp &&
                            typeof comp.onUpdateMoneySignal === 'function' &&
                            typeof comp.getCurrentRate === 'function' &&
                            typeof comp.getAllUserBetData === 'function') {
                            _av._dmComp = comp;
                            if (!comp.__swAvDmHooked) {
                                comp.__swAvDmHooked = true;
                                var _origMoney = comp.onUpdateMoneySignal.bind(comp);
                                comp.onUpdateMoneySignal = function(t) {
                                    if (_av.enabled) {
                                        try { _origMoney(state.visual.balance); } catch(e) {}
                                        return;
                                    }
                                    return _origMoney(t);
                                };
                                if (typeof comp.onUpdateBetValueSignal === 'function' &&
                                    !comp.__swAvDmBVHooked) {
                                    comp.__swAvDmBVHooked = true;
                                    var _origBV = comp.onUpdateBetValueSignal.bind(comp);
                                    comp.onUpdateBetValueSignal = function(t) {
                                        if (_av.enabled) {
                                            try { _origMoney(state.visual.balance); } catch(e) {}
                                            return;
                                        }
                                        return _origBV(t);
                                    };
                                }
                                if (typeof comp.onTakeProfitSignal === 'function' &&
                                    !comp.__swAvDmTPHooked) {
                                    comp.__swAvDmTPHooked = true;
                                    var _origTP2 = comp.onTakeProfitSignal.bind(comp);
                                    comp.onTakeProfitSignal = function(t) {
                                        if (_av.enabled) {
                                            try { _origMoney(state.visual.balance); } catch(e) {}
                                            return;
                                        }
                                        return _origTP2(t);
                                    };
                                }
                                avLog('DATA_MANAGER_HOOKED', {});
                            }
                        }

                        // ── AviatorNetWorkHandler ──────────────────────────────
                        if (!_av._nwhHooked &&
                            typeof comp.bet === 'function' &&
                            typeof comp.takeProfit === 'function' &&
                            typeof comp.sendData === 'function' &&
                            typeof comp.sendAutoTakeProfit === 'function') {
                            avHookNWH(comp);
                        }

                        // ── AviatorGamePlayPanel — updateCountDownState ─────────
                        if (typeof comp.updateCountDownState === 'function' &&
                            typeof comp.applyCompleteState === 'function' &&
                            !comp.__swAvPanelHooked) {
                            comp.__swAvPanelHooked = true;
                            _av.panel = comp;
                            hookedMul = true;

                            var _origUCS = comp.updateCountDownState.bind(comp);
                            comp.updateCountDownState = function(elapsed, totalCountdown, phase) {
                                var ret = _origUCS.apply(this, arguments);
                                if (!_av.enabled) return ret;
                                try {
                                    if (phase === 4) { // FLYING
                                        _av.livePhase = 'flying';
                                        // Đọc rate từ _labelRateText — nguồn chính xác nhất
                                        var rateStr = this._labelRateText && this._labelRateText.string;
                                        if (rateStr) {
                                            var parsed = parseFloat(rateStr);
                                            if (isFinite(parsed) && parsed >= 1) _av.liveMul = parsed;
                                        }

                                        [1, 2].forEach(function(id) {
                                            var slot = _av.slots[id];
                                            var bd   = _av.betDefaults[id];
                                            if (!slot) return;

                                            // ── FIX BUG2: Confirm ngay khi vào phase 4 ─────────
                                            if (slot.outcome === 'waiting' && !_av._flyingInitDone[id]) {
                                                avConfirmBetOnFlyStart(id);
                                                slot = _av.slots[id]; // đọc lại
                                            }

                                            if (!slot.active || slot.cashedOut) return;

                                            // ── FIX BUG4: set _betAmount trước showButtonTakeProfit ─
                                            // showButtonTakeProfit có guard: if(this._betAmount>0)
                                            // Nếu bd._betAmount=0 (do crash trước reset) → guard fail
                                            if (!_av._flyingInitDone[id]) {
                                                _av._flyingInitDone[id] = true;
                                                if (bd) {
                                                    // Đảm bảo _betAmount đúng trước khi show nút
                                                    try { bd._betAmount = slot.amount; } catch(e) {}
                                                    try {
                                                        if (typeof bd.showButtonTakeProfit === 'function')
                                                            bd.showButtonTakeProfit();
                                                    } catch(e) {}
                                                }
                                            }

                                            if (bd && typeof bd.applyRate === 'function') {
                                                try { bd.applyRate(_av.liveMul); } catch(e) {}
                                            }

                                            // Auto cashout
                                            if (slot.autoMul && _av.liveMul >= slot.autoMul) {
                                                avHandleDemoCashout(id);
                                            }
                                        });

                                        avUpdateMulDisplay();

                                    } else if (phase === 2) { // BETTING
                                        if (_av.livePhase === 'flying' || _av.livePhase === 'crashed') {
                                            _av.livePhase = 'betting';
                                            _av.liveMul = 1.00;
                                            _av._flyingInitDone = { 1: false, 2: false };
                                            avUpdateMulDisplay();
                                        } else if (_av.livePhase === 'idle') {
                                            _av.livePhase = 'betting';
                                            _av.liveMul = 1.00;
                                        }
                                    } else if (phase === 1) { // START_NEW_SESSION
                                        _av.livePhase = 'betting';
                                        _av.liveMul = 1.00;
                                        _av._flyingInitDone = { 1: false, 2: false };
                                        avUpdateMulDisplay();
                                    }
                                } catch(e) {}
                                return ret;
                            };
                            avLog('PANEL_HOOKED', {});
                        }

                        // ── AviatorGamePlayBetDefault — hook hoàn toàn ──────────
                        // FIX BUG1 + BUG4: hook onUpdateBetValueSignal trên instance
                        // để kiểm soát việc hiện/ẩn _btnTakeProfit
                        if (typeof comp.applyRate === 'function' &&
                            typeof comp.showButtonTakeProfit === 'function' &&
                            typeof comp.getBetAmount === 'function' &&
                            typeof comp.onButtonTakeProfitClicked === 'function') {

                            // BUG2 FIX: xác định bdId chính xác và ổn định
                            // Ưu tiên theo thứ tự:
                            //   1. comp._avBdId đã cache từ lần scan trước (idempotent)
                            //   2. Field nội bộ của comp: _betId / betId / _eid
                            //   3. Đếm số entry đã có trong _av.betDefaults + 1
                            //      (đúng khi game có đúng 2 BetDefault, scan bất kỳ thứ tự)
                            // QUAN TRỌNG: check __swAvBdHooked SAU khi đã biết bdId,
                            //   KHÔNG trước — tránh skip hook nếu comp bị walk lại
                            var bdId;
                            if (comp._avBdId) {
                                // Đã xác định ở lần scan trước — dùng lại
                                bdId = comp._avBdId;
                            } else {
                                // Thử đọc từ field nội bộ của comp
                                bdId = Number(comp._betId || comp.betId || comp._eid || 0);
                                if (!bdId) {
                                    // Kiểm tra comp đã được cache bằng reference (idempotent)
                                    var _keys = Object.keys(_av.betDefaults);
                                    var _found = false;
                                    for (var _ki = 0; _ki < _keys.length; _ki++) {
                                        if (_av.betDefaults[_keys[_ki]] === comp) {
                                            bdId = Number(_keys[_ki]);
                                            _found = true;
                                            break;
                                        }
                                    }
                                    // BUG2 FIX: _keys.length+1 chính xác là ID tiếp theo
                                    // Lần 1: _keys.length=0 → bdId=1 (cửa đầu tiên được scan)
                                    // Lần 2: _keys.length=1 → bdId=2 (cửa thứ hai)
                                    // Giới hạn 1-2 để tránh vượt quá (game chỉ có 2 cửa)
                                    if (!_found) {
                                        bdId = Math.min(_keys.length + 1, 2);
                                        // Nếu bdId đã bị comp khác dùng, tìm slot trống
                                        if (_av.betDefaults[bdId] && _av.betDefaults[bdId] !== comp) {
                                            bdId = (bdId === 1) ? 2 : 1;
                                        }
                                    }
                                }
                                comp._avBdId = bdId; // cache để lần sau không tính lại
                            }

                            if (_av.betDefaults[bdId] !== comp) {
                                _av.betDefaults[bdId] = comp;
                                avLog('BET_DEFAULT_CACHED', { betId: bdId });
                            }

                            if (!comp.__swAvBdHooked) {
                                comp.__swAvBdHooked = true;
                                // BUG2 FIX: capturedBdId phải đọc từ comp._avBdId (đã xác định đúng)
                                // KHÔNG dùng biến `bdId` local vì closure có thể capture sai
                                // nếu bdId bị tính lại trong vòng lặp sau
                                var capturedBdId = comp._avBdId;
                                var capturedComp = comp;

                                // Override showButtonTakeProfit:
                                // - Khi demo tắt: để game tự xử lý bình thường
                                // - Khi demo bật + đang bay + slot active: cho hiện nút DỪNG
                                // - Khi demo bật + chưa bay (betting phase): bỏ qua lời gọi,
                                //   KHÔNG ẩn btn (tránh race condition với fly start)
                                var _origShowTP = comp.showButtonTakeProfit.bind(comp);
                                comp.showButtonTakeProfit = function() {
                                    if (!_av.enabled) return _origShowTP.apply(this, arguments);
                                    // BUG2 FIX: đọc capturedBdId từ comp._avBdId tại thời điểm gọi
                                    // để đảm bảo luôn dùng đúng ID dù closure bị capture sớm
                                    var resolvedId = this._avBdId || capturedBdId;
                                    var slot = _av.slots[resolvedId];
                                    var isFlying = (_av.livePhase === 'flying' || _av.livePhase === 'takeoff');
                                    var slotActive = slot && slot.active && !slot.cashedOut;
                                    // Chỉ hiện khi thực sự đang bay VÀ slot của đúng cửa này đang active
                                    if (isFlying && slotActive) {
                                        return _origShowTP.apply(this, arguments);
                                    }
                                    // Chưa bay hoặc slot không active: không hiện nút RÚT/DỪNG
                                    // Không ẩn btn ở đây — avSettleRound và avFakeCashoutConfirm lo
                                };

                                avLog('BD_HOOKED', { betId: capturedBdId });
                            }
                        }

                        // ── AviatorController — lifecycle ─────────────────────
                        if (typeof comp.onEndGameEventSignal === 'function' &&
                            typeof comp.onFlyingEventSignal === 'function' &&
                            !comp.__swAvLifeHooked) {
                            comp.__swAvLifeHooked = true;

                            var _origFly = comp.onFlyingEventSignal.bind(comp);
                            comp.onFlyingEventSignal = function(t) {
                                try {
                                    var rate = t && (t.rate || t.aM);
                                    if (rate && isFinite(Number(rate)) && Number(rate) >= 1)
                                        _av.liveMul = Number(rate);
                                    if (_av.livePhase !== 'flying') {
                                        _av.livePhase = 'flying';
                                        _av._flyingInitDone = { 1: false, 2: false };
                                        // ── FIX BUG2 Fallback: confirm tất cả slot waiting ──
                                        // Nếu updateCountDownState không hook được, dùng signal này
                                        [1, 2].forEach(function(id) {
                                            var slot = _av.slots[id];
                                            if (slot && slot.outcome === 'waiting')
                                                avConfirmBetOnFlyStart(id);
                                        });
                                    }
                                } catch(e) {}
                                return _origFly.apply(this, arguments);
                            };

                            var _origEnd = comp.onEndGameEventSignal.bind(comp);
                            comp.onEndGameEventSignal = function() {
                                try {
                                    var crashMul = this._finalRate || _av.liveMul;
                                    _av.livePhase = 'crashed';
                                    avSettleRound(crashMul);
                                    avUpdatePaneUI();
                                } catch(e) {}
                                return _origEnd.apply(this, arguments);
                            };

                            if (typeof comp.onUpdateGameStateSignal === 'function' &&
                                !comp.__swAvStateHooked) {
                                comp.__swAvStateHooked = true;
                                var _origGS = comp.onUpdateGameStateSignal.bind(comp);
                                comp.onUpdateGameStateSignal = function(t) {
                                    try {
                                        var gs = t && (t.state || t.gS);
                                        if (gs === 1 || gs === 2) {
                                            if (_av.livePhase === 'crashed' || _av.livePhase === 'idle') {
                                                _av.livePhase = 'betting';
                                                _av.liveMul = 1.00;
                                                _av.roundId++;
                                                _av._flyingInitDone = { 1: false, 2: false };
                                                [1,2].forEach(function(id) {
                                                    var s = _av.slots[id];
                                                    if (s && (s.outcome==='won'||s.outcome==='lost'||
                                                              s.outcome==='none'||s.outcome==='waiting'))
                                                        _av.slots[id] = {active:false,amount:0,cashedOut:false,mul:null,outcome:'none',_betConfirmed:false};
                                                });
                                                avUpdatePaneUI();
                                            }
                                        }
                                    } catch(e) {}
                                    return _origGS.apply(this, arguments);
                                };
                            }
                            avLog('LIFECYCLE_HOOKED', {});
                        }
                    }

                    var ch = node._children || node.children || [];
                    for (var j = 0; j < ch.length; j++) queue.push(ch[j]);
                }

                _av._mulHooked = hookedMul;
                return hookedMul;
            } catch(e) {
                avLog('HOOK_ERR', { err: String(e) });
                return false;
            }
        }

        // ══════════════════════════════════════════════════════════════════════
        // FAKE SERVER RESPONSE — kích hoạt UI BetDefault
        // FIX BUG1: sau khi gọi, force ẩn _btnTakeProfit ngay + delay 50ms
        // ══════════════════════════════════════════════════════════════════════
        // avForcehideTakeProfit ĐÃ BỊ XÓA — timeout async 50/150ms là root cause
        // khiến nút DỪNG bị ẩn sau khi fly bắt đầu (cả cửa 2 lẫn round 2)
        // Thay bằng: showButtonTakeProfit override chỉ dùng livePhase để guard

        function avFakeServerBetConfirm(eid, amount) {
            var bd = _av.betDefaults[eid];

            // Cách 1: onUpdateBetValueSignal trực tiếp
            // Sau khi gọi, force ẩn _btnTakeProfit ngay — guard phòng trường hợp hook
            // showButtonTakeProfit chưa được đặt lên comp (cửa 2 phiên đầu, scene reload)
            if (bd && typeof bd.onUpdateBetValueSignal === 'function') {
                try {
                    bd._betAmount = amount;
                    bd.onUpdateBetValueSignal({ betId: eid, totalBetAmount: amount });
                    // Ẩn nút RÚT/DỪNG ngay sau khi game vẽ UI — không dùng timeout
                    if (bd._btnTakeProfit && bd._btnTakeProfit.node) bd._btnTakeProfit.node.active = false;
                    avLog('FAKE_CONFIRM_DIRECT', { eid:eid, amount:amount });
                    return;
                } catch(e) {
                    avLog('FAKE_CONFIRM_ERR', { eid:eid, err:String(e) });
                }
            }

            // Cách 2: AviatorController emit
            try {
                if (_av._ctrlComp && typeof _av._ctrlComp.onUpdateBetValueSignal === 'function') {
                    _av._ctrlComp.onUpdateBetValueSignal({ eid: eid, b: amount });
                    if (bd) { bd._betAmount = amount; }
                    return;
                }
            } catch(e2) {}

            // Cách 3: Manual UI update
            if (bd) {
                try {
                    bd._betAmount = amount;
                    if (bd._btnBet && bd._btnBet.node) bd._btnBet.node.active = false;
                    if (bd._nodeDatCuoc) {
                        if (bd._nodeDatCuoc.node) bd._nodeDatCuoc.node.active = false;
                        else bd._nodeDatCuoc.active = false;
                    }
                    if (bd._nodeBetValueContainer) bd._nodeBetValueContainer.active = true;
                    if (bd._nodeBetValueContainerNextSession) bd._nodeBetValueContainerNextSession.active = false;
                    var fmt = avFmt(amount);
                    if (bd._labelBetValue) bd._labelBetValue.string = fmt;
                    if (bd._labelTakeProfit) bd._labelTakeProfit.string = fmt;
                    if (bd._btnAddBetTable && bd._btnAddBetTable.node) bd._btnAddBetTable.node.active = false;
                    avLog('FAKE_CONFIRM_MANUAL', { eid:eid, amount:amount });
                } catch(e) {}
            }
        }

        function avFakeCashoutConfirm(eid, winAmount) {
            var bd = _av.betDefaults[eid];
            if (!bd) return;
            if (typeof bd.onTakeProfitSignal === 'function') {
                try {
                    bd.onTakeProfitSignal({ betId: eid, winAmount: winAmount });
                    return;
                } catch(e) {}
            }
            try {
                bd._betAmount = 0;
                if (bd._btnTakeProfit && bd._btnTakeProfit.node) bd._btnTakeProfit.node.active = false;
                // ── FIX BUG3: format đúng, không có float noise ──
                if (bd._labelWinAmount) bd._labelWinAmount.string = '+' + avFmtDecimal(winAmount) + ' $';
                if (bd._nodeWinAmountContainer) bd._nodeWinAmountContainer.active = true;
                if (bd._nodeBetValueContainer) bd._nodeBetValueContainer.active = false;
            } catch(e) {}
        }

        // ══════════════════════════════════════════════════════════════════════
        // LOGIC DEMO
        // ══════════════════════════════════════════════════════════════════════
        function avHandleDemoBet(eid, v) {
            var slotId = (eid === 2) ? 2 : 1;
            var amount = Number(v) || 0;
            if (!_av.enabled) { avLog('BET_SKIP_DISABLED', {}); return; }
            if (amount <= 0) { sunwinShowToast('⚠️ Số tiền cược không hợp lệ!','error'); return; }

            var curBal = Number(state.visual.balance);
            if (!isFinite(curBal) || curBal < 0) curBal = 0;
            state.visual.balance = curBal;
            if (curBal < amount) {
                sunwinShowToast('⚠️ Số dư không đủ (' + avFmt(curBal) + 'đ / cần ' + avFmt(amount) + 'đ)', 'error');
                return;
            }

            var slot = _av.slots[slotId];

            // Cộng dồn nếu slot đang chờ cùng phiên
            if (slot && slot.outcome === 'waiting' &&
                (_av.livePhase === 'betting' || _av.livePhase === 'idle')) {
                slot.amount += amount;
                slot._betConfirmed = false; // reset để confirm lại với tổng mới
                avFakeServerBetConfirm(slotId, slot.amount);
                sunwinShowToast('✈️ Cửa ' + slotId + ': +' + avFmt(amount) +
                    'đ (tổng chờ ' + avFmt(slot.amount) + 'đ) [DEMO]', 'success');
                avUpdatePaneUI();
                return;
            }

            // Slot mới — waiting (chưa trừ tiền, chờ bay)
            // _betConfirmed: guard chống double-deduct khi fly bắt đầu
            _av.slots[slotId] = {
                active: false, amount: amount, cashedOut: false,
                mul: null, outcome: 'waiting', autoMul: null, _betConfirmed: false
            };
            if (_av.livePhase === 'idle') _av.livePhase = 'betting';

            // Cập nhật UI game: ẩn ĐẶT, hiện số tiền — KHÔNG hiện DỪNG
            avFakeServerBetConfirm(slotId, amount);

            avLog('BET_WAITING', { slot:slotId, amount:amount });
            sunwinShowToast('✈️ Cửa ' + slotId + ': Chờ bay ' + avFmt(amount) + 'đ [DEMO]', 'success');
            avUpdatePaneUI();

            // Fallback: nếu hook updateCountDownState miss phase 4 (thường xảy ra phiên đầu),
            // poll mỗi 300ms cho đến khi livePhase=flying thì trừ tiền
            (function avWaitFlyFallback(sid, maxTries) {
                var tries = 0;
                var t = setInterval(function() {
                    tries++;
                    var sl = _av.slots[sid];
                    if (!sl || sl.outcome !== 'waiting') { clearInterval(t); return; }
                    if (_av.livePhase === 'flying') {
                        clearInterval(t);
                        avConfirmBetOnFlyStart(sid);
                        return;
                    }
                    if (tries >= maxTries) { clearInterval(t); }
                }, 300);
            })(slotId, 60); // tối đa 18 giây chờ
        }

        // avConfirmBetOnFlyStart — trừ tiền ĐÚNG MỘT LẦN khi bay bắt đầu
        // Dùng _betConfirmed flag để chắc chắn không double-deduct dù
        // updateCountDownState và onFlyingEventSignal đều gọi hàm này
        function avConfirmBetOnFlyStart(slotId) {
            var slot = _av.slots[slotId];
            if (!slot || slot.outcome !== 'waiting') return;
            // Guard tuyệt đối: chỉ trừ tiền 1 lần duy nhất
            if (slot._betConfirmed) return;
            slot._betConfirmed = true;

            var curBal = Number(state.visual.balance);
            if (!isFinite(curBal) || curBal < 0) curBal = 0;
            if (curBal < slot.amount) {
                // Hết tiền — hủy
                _av.slots[slotId] = {active:false,amount:0,cashedOut:false,mul:null,outcome:'none'};
                var bd2 = _av.betDefaults[slotId];
                if (bd2) {
                    try {
                        if (bd2._nodeBetValueContainer) bd2._nodeBetValueContainer.active = false;
                        if (bd2._btnBet && bd2._btnBet.node) bd2._btnBet.node.active = true;
                        bd2._betAmount = 0;
                    } catch(e) {}
                }
                sunwinShowToast('⚠️ Cửa ' + slotId + ': Hủy — số dư không đủ khi bay!', 'error');
                avUpdatePaneUI();
                return;
            }

            // Trừ tiền
            state.visual.balance = curBal - slot.amount;
            sunwinSaveConfig();
            avSyncGold();
            sunwinUpdateVisualUI && sunwinUpdateVisualUI();

            // ── FIX BUG4: set bd._betAmount TRƯỚC khi chuyển active ──
            // Đảm bảo guard "if(this._betAmount>0)" trong showButtonTakeProfit pass
            var bd = _av.betDefaults[slotId];
            if (bd) {
                try { bd._betAmount = slot.amount; } catch(e) {}
            }

            // Chuyển sang active
            slot.active  = true;
            slot.outcome = 'pending';

            avLog('BET_CONFIRMED_ON_FLY', { slot:slotId, amount:slot.amount, bal:state.visual.balance });
        }

        function avHandleDemoCashout(eid) {
            var slotId = (eid === 2) ? 2 : 1;
            var slot = _av.slots[slotId];

            if (!slot || !slot.active || slot.cashedOut) {
                sunwinShowToast('⚠️ Cửa ' + slotId + ': Chưa cược hoặc đã rút!', 'error'); return;
            }
            // Cho cashout khi slot đã active (đã được confirm khi bay bắt đầu)
            // Không block theo livePhase vì UI poll có thể chậm hơn 1 frame
            if (_av.livePhase === 'betting' || _av.livePhase === 'idle') {
                sunwinShowToast('⚠️ Cửa ' + slotId + ': Chưa bay!', 'error'); return;
            }

            slot.cashedOut = true;

            // Đọc hệ số nhân tại thời điểm rút
            var curMul = _av.liveMul || 1.00;
            if (_av.panel && _av.panel._labelRateText) {
                var rStr = _av.panel._labelRateText.string;
                if (rStr) {
                    var rParsed = parseFloat(rStr);
                    if (isFinite(rParsed) && rParsed >= 1) curMul = rParsed;
                }
            }

            var betAmt = slot.amount;
            // BUG1 FIX: round về số nguyên — tránh float imprecision (ví dụ 1.95×50000 = 97499.99999...)
            // Math.round(betAmt * curMul) đảm bảo winAmt, balance và UI đều nhất quán
            var winAmt = Math.round(betAmt * curMul);

            slot.active  = false;
            slot.mul     = curMul;
            slot.outcome = 'won';

            state.visual.balance = Math.round((Number(state.visual.balance) || 0) + winAmt);
            sunwinSaveConfig();
            avSyncGold();

            avFakeCashoutConfirm(slotId, winAmt);

            avLog('CASHOUT_OK', { slot:slotId, bet:betAmt, mul:curMul, win:winAmt });
            sunwinShowToast('💸 Cửa ' + slotId + ' @' + curMul.toFixed(2) + 'x → +' + avFmtDecimal(winAmt) + 'đ [DEMO]', 'success');
            sunwinUpdateVisualUI && sunwinUpdateVisualUI();
            avUpdatePaneUI();
        }

        function avSettleRound(crashMul) {
            _av._flyingInitDone = { 1: false, 2: false };
            var hadLoss = false;
            [1, 2].forEach(function(id) {
                var s = _av.slots[id];
                // Slot chờ bay mà crash — hoàn tiền, không trừ
                if (s && s.outcome === 'waiting') {
                    _av.slots[id] = {active:false,amount:0,cashedOut:false,mul:null,outcome:'none',_betConfirmed:false};
                    sunwinShowToast('↩️ Cửa ' + id + ': Phiên kết thúc sớm, chưa trừ tiền', 'success');
                    var bd = _av.betDefaults[id];
                    if (bd) {
                        try {
                            if (bd._nodeBetValueContainer) bd._nodeBetValueContainer.active = false;
                            if (bd._btnBet && bd._btnBet.node) bd._btnBet.node.active = true;
                            bd._betAmount = 0;
                        } catch(e) {}
                    }
                    return;
                }
                if (s && s.active && !s.cashedOut) {
                    s.active  = false;
                    s.outcome = 'lost';
                    s.mul     = crashMul;
                    hadLoss   = true;
                    var bd = _av.betDefaults[id];
                    if (bd) {
                        try {
                            if (bd._btnTakeProfit && bd._btnTakeProfit.node)
                                bd._btnTakeProfit.node.active = false;
                            bd._betAmount = 0;
                            if (bd._nodeBetValueContainer) bd._nodeBetValueContainer.active = false;
                        } catch(e) {}
                    }
                    sunwinShowToast('💥 Cửa ' + id + ': Thua crash @' +
                        (crashMul ? crashMul.toFixed(2) : '?') + 'x [DEMO]', 'error');
                }
            });
            if (hadLoss) {
                sunwinSaveConfig();
                sunwinUpdateVisualUI && sunwinUpdateVisualUI();
            }
            _av.history.unshift({
                roundId: _av.roundId,
                crashMul: crashMul,
                ts: Date.now(),
                s1: Object.assign({}, _av.slots[1]),
                s2: Object.assign({}, _av.slots[2])
            });
            if (_av.history.length > 50) _av.history.pop();
            setTimeout(function() {
                [1,2].forEach(function(id) {
                    if (_av.slots[id] && !_av.slots[id].active)
                        _av.slots[id] = {active:false,amount:0,cashedOut:false,mul:null,outcome:'none',_betConfirmed:false};
                });
                avUpdatePaneUI();
            }, 3000);
            avUpdatePaneUI();
        }

        // ══════════════════════════════════════════════════════════════════════
        // BẬT / TẮT
        // ══════════════════════════════════════════════════════════════════════
        function avSetEnabled(val) {
            _av.enabled = !!val;
            if (_av.enabled) {
                state.visual.enabled = true;
                sunwinSaveConfig();
                avSyncGold();
                if (_av.nwh) avHookNWH(_av.nwh);
                avUpdatePaneUI();
                sunwinUpdateVisualUI && sunwinUpdateVisualUI();
            } else {
                avUpdatePaneUI();
            }
        }

        // ══════════════════════════════════════════════════════════════════════
        // UI PANEL
        // ══════════════════════════════════════════════════════════════════════
        function avUpdateMulDisplay() {
            var pane = document.getElementById('pane-aviator');
            if (!pane) return;
            var mulEl = pane.querySelector('#av-mul');
            var phsEl = pane.querySelector('#av-phase');
            if (mulEl) {
                mulEl.textContent = avMulStr(_av.liveMul);
                mulEl.style.color = _av.livePhase === 'flying'  ? '#4ade80'
                                  : _av.livePhase === 'crashed' ? '#f87171' : '#facc15';
            }
            if (phsEl) {
                var pLabel = {idle:'⏳Chờ',betting:'🕐Đặt cược',flying:'🛫Bay',crashed:'💥Nổ'}[_av.livePhase] || _av.livePhase;
                phsEl.textContent = pLabel;
                phsEl.style.color = _av.livePhase === 'flying'  ? '#4ade80'
                                  : _av.livePhase === 'crashed' ? '#f87171' : '#94a3b8';
            }
        }

        function avUpdatePaneUI() {
            var pane = document.getElementById('pane-aviator');
            if (!pane) return;

            var tog = pane.querySelector('#av-toggle');
            if (tog) {
                tog.textContent = _av.enabled ? '🔴 TẮT DEMO' : '✈️ BẬT DEMO';
                tog.style.background = _av.enabled ? '#7f1d1d' : '#166534';
            }
            var sta = pane.querySelector('#av-status');
            if (sta) {
                var wsH  = _av._wsProtoHooked ? '✅WS' : '❌WS';
                var nwhH = _av._nwhHooked     ? '✅NWH' : '❌NWH';
                var mulH = _av._mulHooked      ? '✅MUL' : '❌MUL';
                var bd1H = _av.betDefaults[1]  ? '✅BD1' : '❌BD1';
                var bd2H = _av.betDefaults[2]  ? '✅BD2' : '❌BD2';
                sta.textContent = wsH + ' ' + nwhH + ' ' + mulH + ' ' + bd1H + ' ' + bd2H;
                sta.style.color = (_av._wsProtoHooked && _av._nwhHooked && _av._mulHooked) ? '#4ade80' : '#f59e0b';
            }
            var gcmEl = pane.querySelector('#av-gcm');
            if (gcmEl) {
                var gcm = avGCM();
                var g = gcm ? gcm.gold : null;
                gcmEl.textContent = 'GCM: ' + (g!=null ? avFmt(g) : '?') + 'đ';
                gcmEl.style.color = (g === state.visual.balance) ? '#4ade80' : '#f59e0b';
            }
            var balEl = pane.querySelector('#av-bal');
            // ── FIX BUG3: dùng avFmtDecimal cho balance panel ──
            if (balEl) balEl.textContent = avFmtDecimal(state.visual.balance) + 'đ';

            avUpdateMulDisplay();

            // ── FIX BUG1 + BUG4: Slots UI — nút DỪNG CHỈ từ panel này, không từ game ──
            [1, 2].forEach(function(id) {
                var s     = _av.slots[id];
                var betB  = pane.querySelector('#av-bet' + id);
                var stopB = pane.querySelector('#av-stop' + id);
                var inf   = pane.querySelector('#av-info' + id);
                if (!betB || !stopB || !inf || !s) return;

                // slot.active=true: đã được confirm khi fly, luôn hiện DỪNG
                // Không check livePhase ở đây — phase có thể chưa update kịp trong UI poll
                if (s.active && !s.cashedOut) {
                    // Slot đang bay — hiện DỪNG
                    betB.style.display  = 'none';
                    betB.disabled       = false;
                    stopB.style.display = 'inline-block';
                    stopB.disabled      = false;
                    var curMul = _av.liveMul || 1;
                    var est = Math.round(s.amount * curMul * 100) / 100;
                    inf.textContent = '🛫 ' + avFmt(s.amount) + 'đ × ' + avMulStr(curMul) + ' ≈ ' + avFmtDecimal(est) + 'đ';
                    inf.style.color = '#4ade80';
                    inf.style.fontWeight = 'bold';

                } else if (s.outcome === 'waiting') {
                    // Chờ bay — ĐẶT mờ
                    betB.style.display  = 'inline-block';
                    betB.style.opacity  = '0.5';
                    betB.disabled       = true;
                    stopB.style.display = 'none';
                    inf.textContent = '⏳ Chờ bay: ' + avFmt(s.amount) + 'đ (chưa trừ tiền)';
                    inf.style.color = '#facc15';
                    inf.style.fontWeight = 'normal';

                } else if (s.outcome === 'won') {
                    betB.style.display  = 'inline-block';
                    betB.style.opacity  = '1';
                    betB.disabled       = false;
                    stopB.style.display = 'none';
                    var won = Math.round(s.amount * (s.mul||1) * 100) / 100;
                    inf.textContent = '✅ Rút @' + avMulStr(s.mul) + ' → +' + avFmtDecimal(won) + 'đ';
                    inf.style.color = '#4ade80';
                    inf.style.fontWeight = 'normal';

                } else if (s.outcome === 'lost') {
                    betB.style.display  = 'inline-block';
                    betB.style.opacity  = '1';
                    betB.disabled       = false;
                    stopB.style.display = 'none';
                    inf.textContent = '💥 Thua crash @' + avMulStr(s.mul);
                    inf.style.color = '#f87171';
                    inf.style.fontWeight = 'normal';

                } else {
                    betB.style.display  = 'inline-block';
                    betB.style.opacity  = '1';
                    betB.disabled       = false;
                    stopB.style.display = 'none';
                    inf.textContent = 'Chưa cược';
                    inf.style.color = '#555';
                    inf.style.fontWeight = 'normal';
                }
            });

            // Lịch sử
            var histEl = pane.querySelector('#av-hist');
            if (histEl) {
                if (!_av.history.length) {
                    histEl.textContent = 'Chưa có ván nào';
                } else {
                    histEl.innerHTML = _av.history.slice(0, 8).map(function(h) {
                        function tag(s, lbl) {
                            if (!s || s.outcome === 'none') return '';
                            var profit = s.outcome === 'won'
                                ? Math.round(s.amount*(s.mul||1)*100)/100 - s.amount
                                : -s.amount;
                            var col = profit >= 0 ? '#4ade80' : '#f87171';
                            return '<span style="color:' + col + '">' + lbl + ':' +
                                (profit>=0?'+':'') + avFmtDecimal(profit) + '</span> ';
                        }
                        return '<div style="border-bottom:1px solid #111;padding:2px 0;">' +
                            '<span style="color:#facc15">R#' + h.roundId + '</span> ' +
                            '<span style="color:#f87171">💥' + (h.crashMul?h.crashMul.toFixed(2):'?') + 'x</span> ' +
                            tag(h.s1,'C1') + tag(h.s2,'C2') + '</div>';
                    }).join('');
                }
            }
        }

        function avInjectTabButton() {
            var tabBar = document.getElementById('qa-tab-bar');
            if (!tabBar || tabBar.querySelector('[data-tab="aviator"]')) return;

            var avTab = document.createElement('button');
            avTab.className = 'qa-tab-btn';
            avTab.setAttribute('data-tab', 'aviator');
            avTab.style.cssText = 'flex:1;background:#0a1520;color:#4ade80;border:none;padding:7px 2px 5px;font-size:9px;cursor:pointer;border-radius:4px;border-bottom:2px solid transparent;font-weight:bold;';
            avTab.innerHTML = '✈️<br/>AV';
            avTab.addEventListener('click', function() {
                document.querySelectorAll('.qa-pane').forEach(function(p) { p.style.display = 'none'; });
                document.querySelectorAll('.qa-tab-btn').forEach(function(b) {
                    b.style.background = '#0a1520'; b.style.borderBottom = '2px solid transparent'; b.style.color = '#78909c';
                });
                avTab.style.background = 'linear-gradient(135deg,#166534,#14532d)';
                avTab.style.borderBottom = '2px solid #4ade80';
                avTab.style.color = '#4ade80';
                var avPane = document.getElementById('pane-aviator');
                if (avPane) avPane.style.display = 'flex';
                avUpdatePaneUI();
            });
            tabBar.appendChild(avTab);

            var body = document.getElementById('qa-panel-body');
            if (body && !document.getElementById('pane-aviator')) {
                var pane = document.createElement('div');
                pane.id = 'pane-aviator';
                pane.className = 'qa-pane';
                pane.style.cssText = 'display:none;flex-direction:column;gap:5px;';
                pane.innerHTML = [
                    '<div style="background:#071018;padding:6px 8px;border-radius:4px;border:1px solid #166534;display:flex;align-items:center;justify-content:space-between;">',
                    '  <div>',
                    '    <div style="color:#4ade80;font-weight:bold;font-size:10px;">✈️ HỆ SỐ THẬT</div>',
                    '    <div id="av-phase" style="color:#94a3b8;font-size:9px;">⏳Chờ</div>',
                    '  </div>',
                    '  <div id="av-mul" style="font-size:24px;font-weight:bold;color:#facc15;">--</div>',
                    '</div>',
                    '<div id="av-status" style="background:#0d1e35;padding:4px 8px;border-radius:4px;font-size:9px;color:#f59e0b;font-family:monospace;"></div>',
                    '<div style="display:flex;gap:4px;">',
                    '  <div id="av-gcm" style="flex:1;background:#0d1e35;padding:4px 6px;border-radius:4px;font-size:8px;color:#94a3b8;"></div>',
                    '  <div style="flex:1;background:#0d1e35;padding:4px 6px;border-radius:4px;border:1px solid #1565c0;">',
                    '    <span style="color:#94a3b8;font-size:8px;">💰Demo:</span>',
                    '    <span id="av-bal" style="color:#facc15;font-weight:bold;font-size:9px;margin-left:4px;">--</span>',
                    '  </div>',
                    '</div>',
                    '<div style="display:flex;gap:3px;">',
                    '  <button id="av-toggle" style="flex:3;padding:8px;border-radius:5px;border:none;font-weight:bold;font-size:11px;cursor:pointer;background:#166534;color:#fff;">✈️ BẬT DEMO</button>',
                    '  <button id="av-addbal" style="flex:1;padding:8px;border-radius:5px;border:none;font-weight:bold;font-size:10px;cursor:pointer;background:#1565c0;color:#fff;">+500K</button>',
                    '</div>',
                    '<div style="background:#0d1e35;padding:6px;border-radius:4px;border:1px solid #1565c0;">',
                    '  <div style="color:#38bdf8;font-weight:bold;font-size:10px;margin-bottom:3px;">🔵 CỬA 1 (eid=1)</div>',
                    '  <div style="display:flex;gap:3px;align-items:center;">',
                    '    <input id="av-amt1" type="number" value="5000" min="1000" step="1000"',
                    '      style="flex:1;background:#071018;color:#fff;border:1px solid #334;padding:4px;border-radius:3px;font-size:11px;">',
                    '    <button id="av-bet1" style="padding:5px 10px;background:#1565c0;color:#fff;border:none;border-radius:3px;font-size:11px;cursor:pointer;font-weight:bold;">ĐẶT</button>',
                    '    <button id="av-stop1" style="padding:5px 8px;background:#b71c1c;color:#fff;border:none;border-radius:3px;font-size:11px;cursor:pointer;font-weight:bold;display:none;">DỪNG</button>',
                    '  </div>',
                    '  <div id="av-info1" style="font-size:9px;color:#555;margin-top:3px;">Chưa cược</div>',
                    '</div>',
                    '<div style="background:#0d1e35;padding:6px;border-radius:4px;border:1px solid #6d28d9;">',
                    '  <div style="color:#a78bfa;font-weight:bold;font-size:10px;margin-bottom:3px;">🟣 CỬA 2 (eid=2)</div>',
                    '  <div style="display:flex;gap:3px;align-items:center;">',
                    '    <input id="av-amt2" type="number" value="5000" min="1000" step="1000"',
                    '      style="flex:1;background:#071018;color:#fff;border:1px solid #334;padding:4px;border-radius:3px;font-size:11px;">',
                    '    <button id="av-bet2" style="padding:5px 10px;background:#6d28d9;color:#fff;border:none;border-radius:3px;font-size:11px;cursor:pointer;font-weight:bold;">ĐẶT</button>',
                    '    <button id="av-stop2" style="padding:5px 8px;background:#b71c1c;color:#fff;border:none;border-radius:3px;font-size:11px;cursor:pointer;font-weight:bold;display:none;">DỪNG</button>',
                    '  </div>',
                    '  <div id="av-info2" style="font-size:9px;color:#555;margin-top:3px;">Chưa cược</div>',
                    '</div>',
                    '<div style="background:#071018;padding:5px;border-radius:4px;border:1px solid #334;">',
                    '  <div style="color:#94a3b8;font-size:9px;font-weight:bold;margin-bottom:2px;">📋 LỊCH SỬ</div>',
                    '  <div id="av-hist" style="font-size:9px;color:#666;max-height:80px;overflow-y:auto;">Chưa có</div>',
                    '</div>',
                ].join('');
                body.appendChild(pane);

                pane.querySelector('#av-toggle').addEventListener('click', function() { avSetEnabled(!_av.enabled); });
                pane.querySelector('#av-addbal').addEventListener('click', function() {
                    state.visual.balance = (Number(state.visual.balance)||0) + 500000;
                    sunwinSaveConfig(); avSyncGold(); sunwinUpdateVisualUI && sunwinUpdateVisualUI(); avUpdatePaneUI();
                    sunwinShowToast('💰 Nạp +500,000đ demo → tổng ' + avFmt(state.visual.balance) + 'đ', 'success');
                });
                function bindSlot(id) {
                    pane.querySelector('#av-bet' + id).addEventListener('click', function() {
                        var amt = Number(pane.querySelector('#av-amt' + id).value) || 5000;
                        avHandleDemoBet(id, amt);
                    });
                    pane.querySelector('#av-stop' + id).addEventListener('click', function() {
                        avHandleDemoCashout(id);
                    });
                }
                bindSlot(1); bindSlot(2);
            }
        }

        // ══════════════════════════════════════════════════════════════════════
        // POLL
        // ══════════════════════════════════════════════════════════════════════
        function avPoll() {
            _av._tick++;
            if (!_av._wsProtoHooked) avHookWSProto();
            if (avIsScene()) {
                if (!_av._mulHooked || !_av._nwhHooked || Object.keys(_av.betDefaults).length < 2) {
                    avHookComponents();
                }
            }
            if (_av.enabled) avSyncGold();
            avUpdatePaneUI();
            if (_av._tick < 1200) setTimeout(avPoll, 1500);
        }

        function avUIPoll() {
            var p = document.getElementById('pane-aviator');
            if (p && p.style.display !== 'none') avUpdatePaneUI();
            var delay = (_av.livePhase === 'flying') ? 200 : 600;
            setTimeout(avUIPoll, delay);
        }

        // Reset khi vào scene
        try {
            var _origSL = sunwinOnSceneLoaded;
            win.sunwinOnSceneLoaded = sunwinOnSceneLoaded = function() {
                _origSL && _origSL.apply(this, arguments);
                var sc = (state.runtime.currentScene || '').toLowerCase();
                if (sc.indexOf('aviator') >= 0 || sc.indexOf('sunphung') >= 0) {
                    _av.nwh = null; _av.panel = null; _av.betDefaults = {};
                    _av._dmComp = null; _av._ctrlComp = null;
                    _av._mulHooked = false; _av._nwhHooked = false;
                    _av.livePhase = 'idle'; _av.liveMul = 1.00; _av._tick = 0;
                    _av.slots = {
                        1:{active:false,amount:0,cashedOut:false,mul:null,outcome:'none'},
                        2:{active:false,amount:0,cashedOut:false,mul:null,outcome:'none'}
                    };
                    _av._flyingInitDone = { 1:false, 2:false };
                    [400, 1200, 2500, 5000].forEach(function(d) { setTimeout(avPoll, d); });
                }
            };
        } catch(e) {}

        avHookWSProto();
        setTimeout(function() {
            if (avIsScene()) { avSyncGold(); }
        }, 1000);
        setTimeout(avPoll, 500);
        setTimeout(avUIPoll, 1000);
        var _tabTick = 0;
        var _tabTimer = setInterval(function() {
            avInjectTabButton();
            if (document.getElementById('pane-aviator') || _tabTick++ > 60) clearInterval(_tabTimer);
        }, 500);
        avLog('MODULE_LOADED', { version: 'v4.1' });

        win.SunwinMock = win.SunwinMock || {};
        win.SunwinMock.av = {
            on:        function() { avSetEnabled(true); },
            off:       function() { avSetEnabled(false); },
            bet:       function(id, amt) { avHandleDemoBet(Number(id)||1, Number(amt)||5000); },
            cashout:   function(id) { avHandleDemoCashout(Number(id)||1); },
            syncGold:  function() { avSyncGold(); return { gcm: avGCM() && avGCM().gold, demo: state.visual.balance }; },
            setMul:    function(m) { _av.liveMul = Number(m)||1; avUpdateMulDisplay(); return _av.liveMul; },
            testCrash: function(m) { _av.livePhase='crashed'; avSettleRound(Number(m)||_av.liveMul); },
            hookNow:   function() { avHookWSProto(); avHookComponents(); return _av; },
            status:    function() {
                var gcm = avGCM();
                return { enabled:_av.enabled, wsProtoHooked:_av._wsProtoHooked, nwhHooked:_av._nwhHooked,
                    mulHooked:_av._mulHooked, betDefaults:Object.keys(_av.betDefaults),
                    phase:_av.livePhase, liveMul:_av.liveMul, slots:_av.slots,
                    demoBalance:state.visual.balance, gcmGold:gcm?gcm.gold:null,
                    gcmSynced:gcm?gcm.gold===state.visual.balance:false,
                    nwh:_av.nwh?{room:_av.nwh.roomName,zone:_av.nwh.zoneType}:null };
            },
            reset: function() {
                [1,2].forEach(function(id){_av.slots[id]={active:false,amount:0,cashedOut:false,mul:null,outcome:'none'};});
                avUpdatePaneUI(); return 'Slots reset';
            }
        };
    })(); // end sunwinAviatorModule

})();
