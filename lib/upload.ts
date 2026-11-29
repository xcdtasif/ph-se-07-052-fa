import type { FormState } from "@/lib/form"

const NO_CONNECTION = "Couldn't reach GridLine; check your connection and try again"

/*
Posts a form to a route handler that answers with the form's state as JSON, reporting how much of
the body has been sent (0 to 1) as it goes. XMLHttpRequest, because fetch can't report an
upload's progress. Never rejects: a lost connection or an answer that isn't JSON is a failed state
*/
export const postFormWithProgress = <Field extends string>(
  url: string,
  formData: FormData,
  onProgress: (sent: number) => void,
) =>
  new Promise<FormState<Field>>((resolve) => {
    const request = new XMLHttpRequest()
    request.open("POST", url)
    request.responseType = "json"
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(event.loaded / event.total)
      }
    }
    request.upload.onload = () => onProgress(1)
    request.onload = () =>
      resolve(
        (request.response as FormState<Field> | null) ?? {
          success: false,
          message: "Something went wrong; try again",
        },
      )
    request.onerror = () => resolve({ success: false, message: NO_CONNECTION })
    request.send(formData)
  })
