import {telegramPollingServer} from './presentation/telegramPollingServer.mjs'

// Трёхслойная архитектура: presentation → application → adapters

telegramPollingServer.start()
