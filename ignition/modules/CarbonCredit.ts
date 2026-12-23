import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("CarbonCreditModule", (m) => {
  const carbon = m.contract("CarbonCredit");
  return { carbon };
});