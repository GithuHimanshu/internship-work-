from employee import Employee
from employee_manager import EmployeeManager

from exceptions import (
    FileStorageError,
    DuplicateEmployeeError,
    EmployeeNotFoundError,
    InvalidEmployeeDataError
)


class EmployeeApp:

    def __init__(self):
        self.manager = EmployeeManager()

    # Display menu
    def display_menu(self):

        print("\n===== Employee Management System =====")
        print("1. Add Employee")
        print("2. Display All Employees")
        print("3. Update Employee")
        print("4. Delete Employee")
        print("5. Exit")

    # Add employee
    def add_employee(self):

        print("\n<---- Add Employee ---->")

        try:
            employee_id = input("Employee ID: ").strip()
            name = input("Employee Name: ").strip()
            department = input("Department: ").strip()
            job_title = input("Job Title: ").strip()
            salary = float(input("Salary: "))
            email = input("Email: ").strip()

            employee = Employee(
                employee_id,
                name,
                department,
                job_title,
                salary,
                email
            )

            self.manager.add_employee(employee)

            print("\nEmployee added successfully.")

        except DuplicateEmployeeError as error:
            print("Error:", error)

        except (ValueError, FileStorageError) as error:
            print("Error:", error)

    # Display all employees
    def display_employees(self):

        try:
            employees = self.manager.get_all_employees()

            if not employees:
                print("\nNo employees found.")
                return

            print(f"\nTotal Employees: {len(employees)}")

            for index, employee in enumerate(employees, start=1):
                print(f"\nEmployee {index}")
                employee.display_employee()

        except FileStorageError as error:
            print("Error:", error)

    # Update employee
    def update_employee(self):

        print("\n<---- Update Employee ---->")

        try:
            employee_id = input("Enter Employee ID: ").strip()

            name = input("Enter New Name: ").strip()
            department = input("Enter New Department: ").strip()
            job_title = input("Enter New Job Title: ").strip()
            salary = float(input("Enter New Salary: "))
            email = input("Enter New Email: ").strip()

            updated_employee = Employee(
                employee_id,
                name,
                department,
                job_title,
                salary,
                email
            )

            self.manager.update_employee(
                employee_id,
                updated_employee
            )

            print("\nEmployee updated successfully.")

        except (
            EmployeeNotFoundError,
            DuplicateEmployeeError,
            InvalidEmployeeDataError,
            FileStorageError,
            ValueError
        ) as error:
            print("Error:", error)

    # Delete employee
    def delete_employee(self):

        print("\n<---- Delete Employee ---->")

        try:
            employee_id = input("Enter Employee ID: ").strip()

            self.manager.delete_employee(employee_id)

            print("\nEmployee deleted successfully.")

        except (EmployeeNotFoundError, FileStorageError) as error:
            print("Error:", error)

    # Run application
    def run(self):

        while True:

            self.display_menu()

            choice = input("\nEnter your choice: ").strip()

            match choice:
                case "1":
                    self.add_employee()

                case "2":
                    self.display_employees()

                case "3":
                    self.update_employee()

                case "4":
                    self.delete_employee()

                case "5":
                    print("\nThank you for using Employee Management System.")
                    break

                case _:
                    print("\nInvalid choice. Please try again.")
