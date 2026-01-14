
<!--
CLID-00KS1T
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import java.util.Arrays;

/**
 * 枚举值校验
 */
public class EnumValueValidator implements ConstraintValidator<ValidEnum, Object> {

    private Class<? extends Enum<?>> enumClass;
    private boolean ignoreCase;

    /**
     *
     * @param constraintAnnotation
     */
    @Override
    public void initialize(ValidEnum constraintAnnotation) {
        this.enumClass = constraintAnnotation.enumClass();
        this.ignoreCase = constraintAnnotation.ignoreCase();
    }

    /**
     *
     * @param value
     * @param context
     * @return
     */
    @Override
    public boolean isValid(Object value, ConstraintValidatorContext context) {
        if (value == null) {
            return true;
        }
        
        Enum<?>[] enumConstants = enumClass.getEnumConstants();
        if (enumConstants == null) {
            return false;
        }
        
        String valueStr = value.toString();
        return Arrays.stream(enumConstants)
                .map(Enum::name)
                .anyMatch(enumName -> 
                    ignoreCase ? 
                    enumName.equalsIgnoreCase(valueStr) : 
                    enumName.equals(valueStr)
                );
    }

}
import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * 枚举值校验注解
 *
 */
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = EnumValueValidator.class)
@Documented
public @interface ValidEnum {
    /**
     *
     * @return
     */
    String message() default "无效的枚举值";

    /**
     *
     * @return
     */
    Class<?>[] groups() default {};

    /**
     *
     * @return
     */
    Class<? extends Payload>[] payload() default {};

    /**
     *
     * @return
     */
    Class<? extends Enum<?>> enumClass();

    /**
     *
     * @return
     */
    boolean ignoreCase() default false;
}
-->
