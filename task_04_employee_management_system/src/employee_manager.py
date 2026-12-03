

from exceptions import (
    DuplicateEmployeeError,
    EmployeeNotFoundError,
    InvalidEmployeeDataError
)
from employee_store import EmployeeStore


class EmployeeManager:

    def __init__(self):
        self.store = EmployeeStore()

    def employee_exists(
        self,
        employee_id=None,
        email=None,
        exclude_employee_id=None,
        employees=None
    ):

        if employees is None:
            employees = self.store.load_employees()

        for employee in employees:

            if employee.get_employee_id() == exclude_employee_id:
                continue

            if (
                employee_id is not None
                and employee.get_employee_id() == employee_id
            ):
                return True

            if (
                email is not None
                and employee.get_email() == email
            ):
                return True

        return False

    def get_all_employees(self):
        return self.store.load_employees()

    def add_employee(self, employee):

        employees = self.store.load_employees()

        if self.employee_exists(
            employee_id=employee.get_employee_id(),
            email=employee.get_email(),
            employees=employees
        ):
            raise DuplicateEmployeeError(
                f"Employee with ID {employee.get_employee_id()} or email {employee.get_email()} already exists."
            )

        employees.append(employee)

        self.store.save_employees(employees)

        return True

    def update_employee(self, employee_id, updated_employee):

        employees = self.store.load_employees()

        for employee in employees:

            if employee.get_employee_id() == employee_id:

                if updated_employee.get_employee_id() != employee_id:
                    raise InvalidEmployeeDataError(
                        "Employee ID cannot be changed."
                    )

                if self.employee_exists(
                    email=updated_employee.get_email(),
                    exclude_employee_id=employee_id,
                    employees=employees
                ):
                    raise DuplicateEmployeeError(
                        "Email already exists."
                    )

                employee.set_name(updated_employee.get_name())
                employee.set_department(updated_employee.get_department())
                employee.set_job_title(updated_employee.get_job_title())
                employee.set_salary(updated_employee.get_salary())
                employee.set_email(updated_employee.get_email())

                self.store.save_employees(employees)

                return True

        raise EmployeeNotFoundError(
            f"Employee with ID {employee_id} not found."
        )

    def delete_employee(self, employee_id):

        employees = self.store.load_employees()

        for employee in employees:

            if employee.get_employee_id() == employee_id:

                employees.remove(employee)

                self.store.save_employees(employees)

                return True

        raise EmployeeNotFoundError(
            f"Employee with ID {employee_id} not found."
        )


# from employee_store import EmployeeStore
# from exceptions import (
#     DuplicateEmployeeError,
#     EmployeeNotFoundError
# )


# class EmployeeManager:
#     def __init__(self):
#         self.store = EmployeeStore()
#         self.employees = self.store.load_employees()

#     def add_employee(self, employee):
#         if self.store.employee_exists(employee.get_employee_id()):
#             raise DuplicateEmployeeError(
#                 f"Employee with ID {employee.get_employee_id()} already exists."
#             )

#         self.employees.append(employee)
#         self.store.save_employees(self.employees)

#         print("Employee added successfully.")

#     def get_employee(self, employee_id):
#         employee = self.store.get_employee_by_id(employee_id)

#         if employee is None:
#             raise EmployeeNotFoundError(
#                 f"Employee with ID {employee_id} does not exist."
#             )

#         return employee

#     def remove_employee(self, employee_id):
#         employee = self.get_employee(employee_id)

#         self.employees.remove(employee)
#         self.store.save_employees(self.employees)

#         print("Employee removed successfully.")

#     def display_all_employees(self):
#         if not self.employees:
#             print("No employees found.")
#             return

#         for employee in self.employees:
#             employee.display_employee()
#             print("-" * 30)
