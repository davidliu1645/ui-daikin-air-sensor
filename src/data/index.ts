import type { DataSource } from './provider'
import { RealDataSource } from './real'
import { MockDataSource } from './mock'

/**
 * 数据源：默认真实链路（mosquitto WS + history.json）。
 * 本地看样式可设 VITE_DATA_SOURCE=mock（纯本地、不连盒子）。
 * 亦可覆盖 VITE_MQTT_URL / VITE_HISTORY_URL。
 */
const useMock = import.meta.env.VITE_DATA_SOURCE === 'mock'

export const dataSource: DataSource = useMock
  ? new MockDataSource()
  : new RealDataSource({
      mqttUrl: import.meta.env.VITE_MQTT_URL || 'ws://192.168.24.10:9001/mqtt',
      historyUrl: import.meta.env.VITE_HISTORY_URL || '/history.json',
    })
