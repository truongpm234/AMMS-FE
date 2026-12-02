import { Input } from "antd";
import { useState, useEffect, useCallback, forwardRef } from "react";
import { formatVietnameseNumber } from "@/utils/format";

/*
 * Hàm format số dùng CHUNG từ utils/format.ts.
 * Trước đây file này có bản sao riêng với cùng lỗi xoá hết dấu "." nên số
 * thập phân bị hiển thị sai (0.018 -> "18"). Re-export để các file đang import
 * từ đây vẫn dùng được mà chỉ còn MỘT nguồn logic duy nhất.
 */
export { formatVietnameseNumber };

/**
 * Chuyển số về chuỗi thô để đưa vào ô input khi user focus.
 *
 * LỖI ĐÃ SỬA: bản cũ dùng `rawValue.toString().replace(/\./g, '')` nên 1.5
 * thành "15" (lệch 10 lần) và 0.018 thành "0018". Số phải giữ nguyên dấu thập
 * phân, chỉ đổi dấu phẩy (định dạng VN) thành dấu chấm cho input HTML.
 */
const toRawString = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return String(value);
  return String(value).replace(/,/g, ".");
};

/**
 * Bỏ phân cách nghìn khỏi chuỗi user gõ, GIỮ dấu thập phân.
 * "1.234.567" -> "1234567";  "1,5" -> "1.5";  "0.018" -> "0.018"
 */
const stripThousandSeparators = (value: string): string => {
  const s = value.trim();
  if (!s) return "";

  const hasDot = s.includes(".");
  const hasComma = s.includes(",");

  if (hasDot && hasComma) {
    // "." là phân cách nghìn, "," là thập phân
    return s.replace(/\./g, "").replace(",", ".");
  }
  if (hasComma) {
    return s.replace(/,/g, ".");
  }
  if (hasDot) {
    const parts = s.split(".");
    const isThousandGrouping =
      parts.length > 1 &&
      parts[0] !== "" &&
      Number(parts[0]) !== 0 &&
      parts.slice(1).every((p) => p.length === 3);
    return isThousandGrouping ? parts.join("") : s;
  }
  return s;
};

export const FloatingInputAntd = forwardRef(({
  label,
  valueType = "string", // "string" | "number" | "integer" | "float"
  formatter,  // Hàm format hiển thị
  parser,     // Hàm parse giá trị nhập
  onFocus,
  onBlur,
  onChange,
  className,
  ...props
}: any, ref: any) => {
  const [isFocused, setIsFocused] = useState(false);
  const [hasValue, setHasValue] = useState(false);
  const [displayValue, setDisplayValue] = useState<string>("");
  const [rawValue, setRawValue] = useState<any>(props.value || "");

  /*
   * formatDisplayValue phải khai báo TRƯỚC useEffect bên dưới vì effect gọi
   * tới nó. Dùng useCallback để tham chiếu ổn định giữa các lần render, tránh
   * effect chạy lại ngoài ý muốn khi props formatter/valueType đổi.
   */
  const formatDisplayValue = useCallback(
    (value: any): string => {
      if (value === "" || value === null || value === undefined) {
        return "";
      }

      const stringValue = value.toString();

      // Nếu có custom formatter, dùng nó
      if (formatter) {
        return formatter(stringValue);
      }

      // Nếu là số và không có formatter, dùng format mặc định
      if (valueType !== "string") {
        return formatVietnameseNumber(stringValue);
      }

      return stringValue;
    },
    [formatter, valueType]
  );

  // Cập nhật giá trị hiển thị
  const updateDisplayValue = useCallback(
    (value: any) => {
      setDisplayValue(formatDisplayValue(value));
    },
    [formatDisplayValue]
  );

  // Theo dõi props.value thay đổi
  useEffect(() => {
    /*
     * Đồng bộ giá trị hiển thị khi parent đổi props.value (form.setFieldsValue).
     * Ba state rawValue/displayValue/hasValue là dữ liệu hiển thị có format nên
     * không suy ra thuần từ props được, buộc phải setState trong effect.
     */
    /* eslint-disable react-hooks/set-state-in-effect */
    if (props.value !== undefined && props.value !== rawValue) {
      setRawValue(props.value);
      updateDisplayValue(props.value);
      setHasValue(!!props.value || props.value === 0);
    } else if (props.value !== undefined) {
      // Ensure hasValue is correct on mount/update even if rawValue matches
      setHasValue(!!props.value || props.value === 0);
      updateDisplayValue(props.value);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [props.value, rawValue, updateDisplayValue]);

  // Hàm parse giá trị từ chuỗi nhập
  const parseInputValue = (value: string): any => {
    if (!value) return null;

    let parsedValue = value;

    // Nếu có custom parser, dùng nó
    if (parser) {
      parsedValue = parser(value);
    } else if (valueType !== "string") {
      // Bỏ dấu phân cách nghìn nhưng GIỮ dấu thập phân
      parsedValue = stripThousandSeparators(value);
    }

    return convertValue(parsedValue);
  };

  // Hàm convert giá trị theo valueType
  const convertValue = (value: string): any => {
    if (value === "" || value === null || value === undefined) {
      return null;
    }

    switch (valueType) {
      case "number":
        const num = Number(value);
        return isNaN(num) ? value : num;

      case "integer":
        const int = parseInt(value, 10);
        return isNaN(int) ? value : int;

      case "float":
        const float = parseFloat(value);
        return isNaN(float) ? value : float;

      case "string":
      default:
        return value;
    }
  };

  // Cập nhật giá trị hiển thị
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;

    // Lưu giá trị thô (chưa format)
    setRawValue(inputValue);

    // Parse giá trị nhập
    const parsedValue = parseInputValue(inputValue);

    // Cập nhật giá trị hiển thị (có format)
    updateDisplayValue(inputValue);

    // Cập nhật trạng thái có giá trị
    setHasValue(!!inputValue);

    // Tạo event mới với giá trị đã convert
    const convertedEvent = {
      ...e,
      target: {
        ...e.target,
        value: parsedValue,
        formattedValue: displayValue,
        originalValue: inputValue,
      },
      currentTarget: {
        ...e.currentTarget,
        value: parsedValue,
      }
    };

    onChange?.(convertedEvent);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);

    // Khi focus, hiển thị giá trị thô (không format)
    if (rawValue !== null && rawValue !== undefined) {
      setDisplayValue(toRawString(rawValue));
    }

    onFocus?.(e);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);

    // Khi blur, format lại giá trị
    if (rawValue !== null && rawValue !== undefined) {
      updateDisplayValue(rawValue);
    }

    onBlur?.(e);
  };

  return (
    <div className="relative">
      <Input
        {...props}
        ref={ref}
        type="text"
        inputMode={valueType !== "string" ? "decimal" : "text"}
        value={displayValue}
        className={`
          block px-2.5 pb-2.5 pt-4 w-full text-sm 
          bg-transparent rounded-base border border-default-medium 
          appearance-none focus:outline-none focus:ring-0 focus:border-brand 
          peer
          ${valueType !== "string" ? "text-end" : ""}
          ${className || ""}
        `}
        placeholder=" "
        onFocus={handleFocus}
        onBlur={handleBlur}
        onChange={handleChange}
      />
      <label
        className={`
          absolute text-sm text-body duration-300 transform -translate-y-4 scale-75 top-1 z-10 
          origin-left  px-2 
          peer-focus:px-2 peer-focus:text-fg-brand 
          peer-placeholder-shown:scale-100 
          peer-placeholder-shown:-translate-y-1/2 
          peer-placeholder-shown:top-1/2 
          peer-focus:top-1 
          peer-focus:scale-75 
          peer-focus:-translate-y-4 
          start-1
          cursor-text
          select-none
          bg-gray-50
          pointer-events-none
          ${(hasValue || isFocused || displayValue) ? "top-1 scale-75 -translate-y-1" : ""}
          ${props.disabled ? "cursor-not-allowed bg-gray-50 rounded-t-sm" : ""}
        `}
      >
        {label}
        {props.required && <span className="text-red-500 ml-1">*</span>}
      </label>
    </div>
  );
});

FloatingInputAntd.displayName = "FloatingInputAntd";