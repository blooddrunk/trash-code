<!--
CLID-00KS16
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.DecimalFormat;
import java.text.NumberFormat;
import java.util.Locale;

/**
 * 数字转换工具类
 * 支持各类数字格式转换、小数位处理、数字格式化等功能
 */
public class NumberConvertUtil {

    /**
     * 将字符串转换为int类型
     * @param str 待转换的字符串
     * @param defaultValue 转换失败时的默认值
     * @return 转换后的int值，失败则返回默认值
     */
    public static int strToInt(String str, int defaultValue) {
        if (str == null || str.trim().isEmpty()) {
            return defaultValue;
        }
        try {
            return Integer.parseInt(str.trim());
        } catch (NumberFormatException e) {
            return defaultValue;
        }
    }

    /**
     * 将字符串转换为long类型
     * @param str 待转换的字符串
     * @param defaultValue 转换失败时的默认值
     * @return 转换后的long值，失败则返回默认值
     */
    public static long strToLong(String str, long defaultValue) {
        if (str == null || str.trim().isEmpty()) {
            return defaultValue;
        }
        try {
            return Long.parseLong(str.trim());
        } catch (NumberFormatException e) {
            return defaultValue;
        }
    }

    /**
     * 将字符串转换为double类型
     * @param str 待转换的字符串
     * @param defaultValue 转换失败时的默认值
     * @return 转换后的double值，失败则返回默认值
     */
    public static double strToDouble(String str, double defaultValue) {
        if (str == null || str.trim().isEmpty()) {
            return defaultValue;
        }
        try {
            return Double.parseDouble(str.trim());
        } catch (NumberFormatException e) {
            return defaultValue;
        }
    }

    /**
     * 将字符串转换为BigDecimal类型
     * @param str 待转换的字符串
     * @param defaultValue 转换失败时的默认值
     * @return 转换后的BigDecimal值，失败则返回默认值
     */
    public static BigDecimal strToBigDecimal(String str, BigDecimal defaultValue) {
        if (str == null || str.trim().isEmpty()) {
            return defaultValue;
        }
        try {
            return new BigDecimal(str.trim());
        } catch (NumberFormatException e) {
            return defaultValue;
        }
    }

    /**
     * 保留小数位数（四舍五入）
     * @param number 待处理的数字
     * @param scale 保留的小数位数
     * @return 处理后的数字
     */
    public static double keepDecimalPlaces(double number, int scale) {
        if (scale < 0) {
            throw new IllegalArgumentException("小数位数不能为负数");
        }
        return new BigDecimal(number).setScale(scale, RoundingMode.HALF_UP).doubleValue();
    }

    /**
     * 保留小数位数（四舍五入）
     * @param number 待处理的数字
     * @param scale 保留的小数位数
     * @return 处理后的数字
     */
    public static BigDecimal keepDecimalPlaces(BigDecimal number, int scale) {
        if (number == null) {
            return null;
        }
        if (scale < 0) {
            throw new IllegalArgumentException("小数位数不能为负数");
        }
        return number.setScale(scale, RoundingMode.HALF_UP);
    }

    /**
     * 保留小数位数（向上取整）
     * @param number 待处理的数字
     * @param scale 保留的小数位数
     * @return 处理后的数字
     */
    public static double roundUp(double number, int scale) {
        if (scale < 0) {
            throw new IllegalArgumentException("小数位数不能为负数");
        }
        return new BigDecimal(number).setScale(scale, RoundingMode.UP).doubleValue();
    }

    /**
     * 保留小数位数（向下取整）
     * @param number 待处理的数字
     * @param scale 保留的小数位数
     * @return 处理后的数字
     */
    public static double roundDown(double number, int scale) {
        if (scale < 0) {
            throw new IllegalArgumentException("小数位数不能为负数");
        }
        return new BigDecimal(number).setScale(scale, RoundingMode.DOWN).doubleValue();
    }

    /**
     * 格式化数字为指定小数位数的字符串
     * @param number 待格式化的数字
     * @param decimalPlaces 小数位数
     * @return 格式化后的字符串
     */
    public static String formatNumber(double number, int decimalPlaces) {
        if (decimalPlaces < 0) {
            throw new IllegalArgumentException("小数位数不能为负数");
        }
        
        StringBuilder pattern = new StringBuilder("#");
        if (decimalPlaces > 0) {
            pattern.append(".");
            for (int i = 0; i < decimalPlaces; i++) {
                pattern.append("0");
            }
        }
        
        DecimalFormat df = new DecimalFormat(pattern.toString());
        return df.format(number);
    }

    /**
     * 格式化数字为带千位分隔符的字符串
     * @param number 待格式化的数字
     * @return 带千位分隔符的字符串
     */
    public static String formatWithThousandSeparator(long number) {
        NumberFormat nf = NumberFormat.getInstance(Locale.CHINA);
        return nf.format(number);
    }

    /**
     * 格式化数字为带千位分隔符和指定小数位的字符串
     * @param number 待格式化的数字
     * @param decimalPlaces 小数位数
     * @return 格式化后的字符串
     */
    public static String formatWithThousandSeparator(double number, int decimalPlaces) {
        if (decimalPlaces < 0) {
            throw new IllegalArgumentException("小数位数不能为负数");
        }
        
        NumberFormat nf = NumberFormat.getInstance(Locale.CHINA);
        nf.setMinimumFractionDigits(decimalPlaces);
        nf.setMaximumFractionDigits(decimalPlaces);
        return nf.format(number);
    }

    /**
     * 将数字转换为百分比格式
     * @param number 待转换的数字（如0.123表示12.3%）
     * @param decimalPlaces 小数位数
     * @return 百分比格式的字符串
     */
    public static String toPercentage(double number, int decimalPlaces) {
        if (decimalPlaces < 0) {
            throw new IllegalArgumentException("小数位数不能为负数");
        }
        
        NumberFormat nf = NumberFormat.getPercentInstance(Locale.CHINA);
        nf.setMinimumFractionDigits(decimalPlaces);
        nf.setMaximumFractionDigits(decimalPlaces);
        return nf.format(number);
    }

    /**
     * 将数字转换为指定精度的字符串，移除末尾多余的0
     * @param number 待转换的数字
     * @param maxDecimalPlaces 最大小数位数
     * @return 处理后的字符串
     */
    public static String toCompactString(double number, int maxDecimalPlaces) {
        if (maxDecimalPlaces < 0) {
            throw new IllegalArgumentException("最大小数位数不能为负数");
        }
        
        BigDecimal bd = new BigDecimal(number).setScale(maxDecimalPlaces, RoundingMode.HALF_UP);
        String str = bd.toPlainString();
        
        // 移除末尾的0和可能的小数点
        if (str.contains(".")) {
            str = str.replaceAll("0+$", "").replaceAll("\\.$", "");
        }
        
        return str;
    }

    /**
     * 测试方法
     */
    public static void main(String[] args) {
        // 测试字符串转数字
        System.out.println("字符串转int: " + strToInt("123", 0));
        System.out.println("字符串转long: " + strToLong("123456789", 0));
        System.out.println("字符串转double: " + strToDouble("123.456", 0));
        
        // 测试小数位处理
        System.out.println("\n保留2位小数(四舍五入): " + keepDecimalPlaces(123.4567, 2));
        System.out.println("保留2位小数(向上取整): " + roundUp(123.451, 2));
        System.out.println("保留2位小数(向下取整): " + roundDown(123.459, 2));
        
        // 测试数字格式化
        System.out.println("\n格式化数字(2位小数): " + formatNumber(123.4, 2));
        System.out.println("千位分隔符: " + formatWithThousandSeparator(1234567));
        System.out.println("千位分隔符(2位小数): " + formatWithThousandSeparator(1234567.891, 2));
        
        // 测试百分比转换
        System.out.println("\n百分比格式(1位小数): " + toPercentage(0.1234, 1));
        
        // 测试紧凑格式
        System.out.println("\n紧凑格式(最多3位小数): " + toCompactString(123.4500, 3));
        System.out.println("紧凑格式(最多3位小数): " + toCompactString(123.000, 3));
    }
}
-->
