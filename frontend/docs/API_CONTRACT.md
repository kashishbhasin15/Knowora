# NeuroQA frontend: expected API contract

All paths come from `.env` (`VITE_EP_*`), none are hardcoded. Use `:id` for path params. Types live in `src/types/index.ts`.
Auth: `VITE_AUTH_MODE=bearer` sends `Authorization: Bearer <accessToken>`; `cookie` sends credentials (enable CORS credentials on the server).
Errors: non-2xx with JSON `{message|detail|error: string}`. 401 triggers refresh (if `VITE_EP_REFRESH` set), then logout.

| Env key | Method | Request | Response |
|---|---|---|---|
| SIGNUP | POST | `{fullName,email,password}` | `{user, accessToken?, refreshToken?}` |
| LOGIN | POST | `{email,password}` | `{user, accessToken?, refreshToken?}` (401 = bad credentials) |
| LOGOUT | POST | none | any |
| REFRESH | POST | `{refreshToken}` (bearer) or cookie | `{accessToken, refreshToken?}` |
| ME | GET | none | `User` `{id,fullName,email,avatarUrl?,createdAt?,status?}` |
| FORGOT_PASSWORD | POST | `{email}` | any |
| CONVERSATIONS | GET `?q=` / POST `{title}` / DELETE (clear all) | | `Conversation[]` `{id,title,updatedAt}` / `Conversation` |
| CONVERSATION | PATCH `{title}` / DELETE | path with `:id` | `Conversation` / any |
| MESSAGES | GET / POST `{role,content,result?}` | path with `:id` | `Message[]` `{id,conversationId,role,content,createdAt,result?}` / `Message` |
| DOCUMENTS | GET (list) / POST multipart field `file`; DELETE `<DOCUMENTS>/{id}` | | `Document[]` / `{id,name,size?,status?}` |
| ASK | POST | `{question, context? , documentId?, conversationId?}` | `{answered:boolean, answer:string\|null, sourcePassage?, span?:{start,end}, confidence?, status?}` |
| PROFILE | GET / PATCH `{fullName?,email?,avatarUrl?}` | | `Profile` |
| CHANGE_PASSWORD | POST | `{currentPassword,newPassword}` | any |
| DELETE_ACCOUNT | DELETE | | any |

`span` is a character offset into `sourcePassage`. If your backend returns different field names, adapt the one mapping point: the `*Service.ts` files in `src/services/api/`.
