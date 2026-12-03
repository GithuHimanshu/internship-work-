import json
from pathlib import Path
from employee import Employee
from exceptions import (
    FileStorageError,
)
# JSON_FILE = Path(__file__).resolve().parent.parent / "data" / "employee.json"
JSON_FILE = (
    Path(__file__).resolve().parents[2]
    / "data"
    / "employee.json"
)
# print(JSON_FILE.exists())
# print(JSON_FILE.name)
# print(JSON_FILE.suffix)
# print(file_path.parent)
# print(file_path.resolve())
# print(Path(__file__).resolve())
# print(Path(__file__).resolve().parent)
# print(Path(__file__).resolve().parent.parent)
# print(JSON_FILE.is_file())
# print(JSON_FILE.stem)
# with JSON_FILE.open("r", encoding="utf-8") as file:
#     data = json.load(file)

# print(data)


class EmployeeStore:

    def __init__(self):
        self.data_file = JSON_FILE

    def load_employees(self):

        if not self.data_file.exists():
            return []

        try:
            with self.data_file.open("r", encoding="utf-8") as file:
                data = json.load(file)

        except json.JSONDecodeError as error:
            raise FileStorageError(
                "Employee file contains invalid JSON."
            ) from error

        except OSError as error:
            raise FileStorageError(
                "Could not read employee file."
            ) from error

        if not isinstance(data, list):
            raise FileStorageError(
                "Employee data must be a list."
            )

        employees = []

        for item in data:
            try:
                employee = Employee.from_dict(item)
                employees.append(employee)

            except (KeyError, TypeError, ValueError) as error:
                raise FileStorageError(
                    "Invalid employee data in JSON file."
                ) from error

        return employees

    def save_employees(self, employees):

        if employees is None:
            raise ValueError("Employee list cannot be None.")

        try:
            employees_data = [
                employee.to_dict()
                for employee in employees
            ]

            self.data_file.parent.mkdir(
                parents=True,
                exist_ok=True
            )

            with self.data_file.open("w", encoding="utf-8") as file:
                json.dump(employees_data, file, indent=4)

        except (OSError, TypeError, ValueError) as error:
            raise FileStorageError(
                "Could not save employee data."
            ) from error


# class EmployeeStore:

#     def __init__(self):
#         self.data_file = JSON_FILE

#     def load_employees(self):
#         if not JSON_FILE.exists():
#             return []
#         try:
#             with JSON_FILE.open("r", encoding="utf-8") as file:
#                 data = json.load(file)

#         except json.JSONDecodeError as error:
#             raise FileStorageError(
#                 "Employee file contains invalid JSON."
#             ) from error
#         except OSError as error:
#             raise FileStorageError(
#                 "Could not read employee file."
#             ) from error
#         if not isinstance(data, list):
#             raise FileStorageError(
#                 "Employee data must be a list."
#             )

#         employees = []

#         for item in data:
#             try:
#                 employee = Employee.from_dict(item)
#                 employees.append(employee)

#             except (KeyError, TypeError, ValueError) as error:
#                 raise FileStorageError(
#                     "Invalid employee data in JSON file."
#                 ) from error
#         return employees

#     def employee_exists(self, employee_id, email):
#         employees = self.load_employees()
#         for employee in employees:
#             if employee.get_employee_id() == employee_id:
#                 return True
#             if employee.get_email() == email:
#                 return True

#             return False

#     def save_employees(self, employee_list):
#         if employee_list is None:
#             raise ValueError("Employee list cannot be None.")
#         employees_data = []

#         for employee in employee_list:

#             if self.employee_exists(
#                 employee.get_employee_id(),
#                 employee.get_email()
#             ):
#                 raise DuplicateEmployeeError(
#                     "Employee ID or email already exists."
#                 )

#             employees_data.append(employee.to_dict())
#         try:

#             with JSON_FILE.open("w", encoding="utf-8") as file:
#                 json.dump(employees_data, file, indent=4)

#         except OSError as error:
#             raise FileStorageError(
#                 "Could not save employee data."
#             ) from error

#     def get_all_employees(self):

#         return self.load_employees()

#     def delete_employee(self, employee_id):
#         employees = self.load_employees()
#         for employee in employees:

#             if employee.get_employee_id() == employee_id:

#                 employees.remove(employee)

#                 self.save_employees(employees)

#                 return True
#             raise EmployeeNotFoundError(
#                 f"Employee with ID {employee_id} not found."

#             )

#     def update_employee(self, employee_id, updated_employee):

#         employees = self.load_employees()

#         for employee in employees:

#             if employee.get_employee_id() == employee_id:

#                 if updated_employee.get_employee_id() != employee_id:
#                     raise InvalidEmployeeDataError(
#                         "Employee ID cannot be changed."
#                     )

#                 for existing in employees:

#                     if existing.get_employee_id() != employee_id:
#                         if existing.get_email() == updated_employee.get_email():
#                             raise DuplicateEmployeeError(
#                                 "Email already exists."
#                             )

#                 employee.set_name(updated_employee.get_name())
#                 employee.set_department(updated_employee.get_department())
#                 employee.set_job_title(updated_employee.get_job_title())
#                 employee.set_salary(updated_employee.get_salary())
#                 employee.set_email(updated_employee.get_email())

#                 self.save_employees(employees)

#                 return True

#         raise EmployeeNotFoundError(
#             f"Employee with ID {employee_id} not found."
#         )


# data = EmployeeStore()
# print(data, type(data))
# with open("movies.json", "w") as json_file:
#     json.dump(movie_dict, json_file)
#     json_str = json.dumps(movie_dict)

#     # print(json_str)
# with open("movies.json", "r") as json_file:
#     movie_dict_from_json = json.load(json_file)

# print(movie_dict_from_json == movie_dict)  # True
