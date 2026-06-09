import type { connect } from "mqtt";

interface MqttModuleShape {
  connect?: typeof connect;
  default?: { connect?: typeof connect } | typeof connect;
}

/**
 * Resolves the connect function from a dynamically imported MQTT module.
 * This handles ESM/CommonJS module wrapper differences isomorphically.
 */
export function getMqttConnectFn(mqttModule: unknown): typeof connect {
  const mod = mqttModule as MqttModuleShape;

  if (typeof mod.connect === "function") {
    return mod.connect;
  }

  const defaultVal = mod.default;
  if (defaultVal) {
    if (typeof defaultVal === "function") {
      return defaultVal;
    }
    if (typeof defaultVal.connect === "function") {
      return defaultVal.connect;
    }
  }

  throw new Error("Could not find connect function in MQTT module");
}
