<!--
CLID-00KS11
import org.apache.commons.lang3.StringUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 正则表达式工具类
 * 提供常用的字符串验证、提取、替换等正则匹配处理功能
 */
public class RegexUtils {

    // 常用正则表达式常量
    /** 邮箱正则 */
    public static final String EMAIL_REGEX = "^[a-zA-Z0-9_-]+@[a-zA-Z0-9_-]+(\\.[a-zA-Z0-9_-]+)+$";
    /** 手机号正则（中国大陆） */
    public static final String PHONE_REGEX = "^1[3-9]\\d{9}$";
    /** 身份证号正则（18位） */
    public static final String ID_CARD_REGEX = "^[1-9]\\d{5}(18|19|20)\\d{2}((0[1-9])|(1[0-2]))(([0-2][1-9])|10|20|30|31)\\d{3}[0-9Xx]$";
    /** 网址正则 */
    public static final String URL_REGEX = "^((https?|ftp|file):\\/\\/)?([\\da-z.-]+)\\.([a-z.]{2,6})([\\/\\w .-]*)*\\/?$";
    /** 整数正则 */
    public static final String INTEGER_REGEX = "^-?\\d+$";
    /** 正整数正则 */
    public static final String POSITIVE_INTEGER_REGEX = "^\\d+$";
    /** 浮点数正则 */
    public static final String DOUBLE_REGEX = "^-?\\d+\\.\\d+$";
    /** 中文字符正则 */
    public static final String CHINESE_REGEX = "^[\\u4e00-\\u9fa5]+$";
    /** 用户名正则（字母开头，允许字母、数字、下划线，长度4-16位） */
    public static final String USERNAME_REGEX = "^[a-zA-Z][a-zA-Z0-9_]{3,15}$";
    /** 密码正则（至少8位，包含大小写字母、数字和特殊字符） */
    public static final String PASSWORD_REGEX = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$";
    /** 日期正则（yyyy-MM-dd） */
    public static final String DATE_REGEX = "^\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])$";
    /** 时间正则（HH:mm:ss） */
    public static final String TIME_REGEX = "^([01]\\d|2[0-3]):[0-5]\\d:[0-5]\\d$";

    /**
     * 验证字符串是否匹配正则表达式
     * @param str 待验证的字符串
     * @param regex 正则表达式
     * @return 如果匹配返回true，否则返回false
     */
    public static boolean matches(String str, String regex) {
        if (StringUtils.isBlank(str) || StringUtils.isBlank(regex)) {
            return false;
        }
        return Pattern.matches(regex, str);
    }

    /**
     * 验证邮箱格式
     * @param email 邮箱地址
     * @return 格式正确返回true，否则返回false
     */
    public static boolean isEmail(String email) {
        return matches(email, EMAIL_REGEX);
    }

    /**
     * 验证手机号格式（中国大陆）
     * @param phone 手机号
     * @return 格式正确返回true，否则返回false
     */
    public static boolean isPhone(String phone) {
        return matches(phone, PHONE_REGEX);
    }

    /**
     * 验证身份证号格式（18位）
     * @param idCard 身份证号
     * @return 格式正确返回true，否则返回false
     */
    public static boolean isIdCard(String idCard) {
        return matches(idCard, ID_CARD_REGEX);
    }

    /**
     * 验证URL格式
     * @param url 网址
     * @return 格式正确返回true，否则返回false
     */
    public static boolean isUrl(String url) {
        return matches(url, URL_REGEX);
    }

    /**
     * 验证是否为整数
     * @param str 待验证字符串
     * @return 是整数返回true，否则返回false
     */
    public static boolean isInteger(String str) {
        return matches(str, INTEGER_REGEX);
    }

    /**
     * 验证是否为浮点数
     * @param str 待验证字符串
     * @return 是浮点数返回true，否则返回false
     */
    public static boolean isDouble(String str) {
        return matches(str, DOUBLE_REGEX);
    }

    /**
     * 验证是否为纯中文字符
     * @param str 待验证字符串
     * @return 是纯中文字符返回true，否则返回false
     */
    public static boolean isChinese(String str) {
        return matches(str, CHINESE_REGEX);
    }

    /**
     * 验证用户名格式
     * @param username 用户名
     * @return 格式正确返回true，否则返回false
     */
    public static boolean isUsername(String username) {
        return matches(username, USERNAME_REGEX);
    }

    /**
     * 验证密码格式
     * @param password 密码
     * @return 格式正确返回true，否则返回false
     */
    public static boolean isPassword(String password) {
        return matches(password, PASSWORD_REGEX);
    }

    /**
     * 验证日期格式（yyyy-MM-dd）
     * @param date 日期字符串
     * @return 格式正确返回true，否则返回false
     */
    public static boolean isDate(String date) {
        return matches(date, DATE_REGEX);
    }

    /**
     * 验证时间格式（HH:mm:ss）
     * @param time 时间字符串
     * @return 格式正确返回true，否则返回false
     */
    public static boolean isTime(String time) {
        return matches(time, TIME_REGEX);
    }

    /**
     * 从字符串中提取所有匹配正则表达式的子串
     * @param str 源字符串
     * @param regex 正则表达式
     * @return 匹配的子串列表，无匹配则返回空列表
     */
    public static List<String> extractMatches(String str, String regex) {
        List<String> result = new ArrayList<>();
        if (str == null || regex == null) {
            return result;
        }

        Pattern pattern = Pattern.compile(regex);
        Matcher matcher = pattern.matcher(str);

        while (matcher.find()) {
            result.add(matcher.group());
        }

        return result;
    }

    /**
     * 从字符串中提取第一个匹配正则表达式的子串
     * @param str 源字符串
     * @param regex 正则表达式
     * @return 第一个匹配的子串，无匹配则返回null
     */
    public static String extractFirstMatch(String str, String regex) {
        if (str == null || regex == null) {
            return null;
        }

        Pattern pattern = Pattern.compile(regex);
        Matcher matcher = pattern.matcher(str);

        if (matcher.find()) {
            return matcher.group();
        }

        return null;
    }

    /**
     * 替换字符串中所有匹配正则表达式的子串
     * @param str 源字符串
     * @param regex 正则表达式
     * @param replacement 替换字符串
     * @return 替换后的字符串
     */
    public static String replaceAll(String str, String regex, String replacement) {
        if (str == null || regex == null || replacement == null) {
            return str;
        }

        return str.replaceAll(regex, replacement);
    }

    /**
     * 替换字符串中第一个匹配正则表达式的子串
     * @param str 源字符串
     * @param regex 正则表达式
     * @param replacement 替换字符串
     * @return 替换后的字符串
     */
    public static String replaceFirst(String str, String regex, String replacement) {
        if (str == null || regex == null || replacement == null) {
            return str;
        }

        return str.replaceFirst(regex, replacement);
    }

    /**
     * 移除字符串中所有匹配正则表达式的子串
     * @param str 源字符串
     * @param regex 正则表达式
     * @return 处理后的字符串
     */
    public static String removeAll(String str, String regex) {
        return replaceAll(str, regex, "");
    }

    /**
     * 统计字符串中匹配正则表达式的子串出现次数
     * @param str 源字符串
     * @param regex 正则表达式
     * @return 匹配次数
     */
    public static int countMatches(String str, String regex) {
        if (str == null || regex == null) {
            return 0;
        }

        Pattern pattern = Pattern.compile(regex);
        Matcher matcher = pattern.matcher(str);

        int count = 0;
        while (matcher.find()) {
            count++;
        }

        return count;
    }

    /**
     * 测试方法
     */
    public static void main(String[] args) {
        // 测试验证功能
        System.out.println("邮箱验证(正确): " + isEmail("test@example.com"));
        System.out.println("邮箱验证(错误): " + isEmail("test.example.com"));
        System.out.println("手机号验证(正确): " + isPhone("13812345678"));
        System.out.println("手机号验证(错误): " + isPhone("12345678901"));
        System.out.println("身份证验证: " + isIdCard("110101199001011234"));
        System.out.println("URL验证: " + isUrl("https://www.example.com"));
        
        // 测试提取功能
        String text = "联系电话: 13812345678, 邮箱: test@example.com, 备用电话: 13987654321";
        System.out.println("\n提取所有手机号: " + extractMatches(text, PHONE_REGEX));
        System.out.println("提取第一个邮箱: " + extractFirstMatch(text, EMAIL_REGEX));
        
        // 测试替换功能
        String original = "价格: 100元, 数量: 5个, 总价: 500元";
        String replaced = replaceAll(original, "\\d+", "***");
        System.out.println("\n替换前: " + original);
        System.out.println("替换后: " + replaced);
        
        // 测试统计功能
        String testStr = "a1b2c3d4e5f6";
	  
        System.out.println("\n数字出现次数: " + countMatches(testStr, "\\d"));
        System.out.println("字母出现次数: " + countMatches(testStr, "[a-zA-Z]"));
    }
}
-->
