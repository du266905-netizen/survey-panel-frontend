/**
 * 收款通道已收口为 Cryptomus（加密货币）+ 银行转账。
 * 原 PayPal / Alipay 通道已彻底退役。
 */
export const loadPaymentChannels = async () => ({
  card: false,
  crypto: true,
  bankTransfer: true,
});
