// CLID-00KSE3
// 给数据添加千分位分割
const addCommas = str => {
  let result = '';
  str = (str || 0).toString();

  while (str.length > 3) {
      result = `,${str.slice(-3)}${result}`;
      str = str.slice(0, str.length - 3);
  }
  if (str) {
      result = str + result;
  }
  return result;
};
export default addCommas;
