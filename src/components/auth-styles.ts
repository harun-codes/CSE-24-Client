export const authStyles = {
  form:
    "grid min-w-0 content-center gap-4",

  label:
    "block font-semibold",

  input:
    "mt-1.5 w-full rounded-[11px] border border-[#dbe1ee] bg-transparent px-3.5 py-3 text-[16px] font-normal outline-none focus:outline-2 focus:outline-[#8176f8] dark:border-[#495474]",

  link:
    "font-semibold text-primary dark:text-[#bcb5ff]",

  hint:
    "text-[#566079] dark:text-[#c4cce0]",

  alert:
    "rounded-[10px] bg-[#ffe4e6] p-3 text-[#981b38]",

  action:
    "flex items-center justify-center gap-1.5 font-semibold cursor-pointer disabled:cursor-wait disabled:opacity-60 text-primary dark:text-[#bcb5ff]",

  submit:
    "flex items-center justify-center gap-1.5 font-semibold cursor-pointer disabled:cursor-wait disabled:opacity-60 w-full min-h-12 bg-primary text-white rounded-[11px] px-3.5 py-3",

  google:
    "flex items-center justify-center gap-1.5 font-semibold cursor-pointer disabled:cursor-wait disabled:opacity-60 w-full rounded-[11px] border border-[#dbe1ee] px-3.5 py-3 dark:border-[#495474]",
} as const;